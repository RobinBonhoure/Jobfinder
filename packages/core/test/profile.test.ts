import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { entryMatches } from "../src/domain/criteria";
import { CriteriaDocument, foldSample, invalidEntries, linesToList } from "../src/domain/profile";
import { formatJson } from "../src/json";
import { profilePath } from "../src/paths";

describe("formatJson", () => {
  // Les fichiers écrits par l'app doivent rester conformes à `pnpm lint` (Biome les formate).
  it.each(["criteria.json", "identity.json", "profile.json", "cv-translations.en.json"])(
    "réécrit profile/%s à l'identique",
    (name) => {
      const raw = readFileSync(profilePath(name), "utf8");
      expect(formatJson(JSON.parse(raw))).toBe(raw);
    },
  );

  it("garde un tableau court sur une ligne et déplie un tableau long", () => {
    const out = formatJson({ short: ["a", "b"], long: Array.from({ length: 20 }, (_, i) => `motif-${i}`) });
    expect(out).toContain('"short": ["a", "b"],');
    expect(out).toContain('"long": [\n    "motif-0",');
  });
});

describe("critères de filtrage", () => {
  const base = CriteriaDocument.parse({ roleTitlePatterns: ["dev"], requiredStack: ["react, react.js"] });

  it("accepte des éléments valides", () => {
    expect(invalidEntries(base)).toEqual([]);
  });

  it("signale un élément invalide avec sa liste et sa ligne", () => {
    const errors = invalidEntries({ ...base, titleExclusions: ["ok", "/(sans fin/"] });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/« Exclusions sur le titre », ligne 2 : Motif avancé invalide/);
  });

  it("ne valide pas les noms d'entreprise comme des éléments", () => {
    expect(invalidEntries({ ...base, companyExclusions: ["Acme (France)"] } as typeof base)).toEqual([]);
  });

  it("n'accepte une Exception que dans les listes d'exclusion", () => {
    const exception = { match: "php", unless: "react" };
    expect(CriteriaDocument.safeParse({ ...base, titleExclusions: [exception] }).success).toBe(true);
    expect(CriteriaDocument.safeParse({ ...base, requiredStack: [exception] }).success).toBe(false);
  });

  it("découpe une zone de texte en lignes utiles", () => {
    expect(linesToList("  a \n\n b\r\n")).toEqual(["a", "b"]);
  });
});

describe("testeur de critères", () => {
  it("plie l'échantillon comme le filtre", () => {
    const folded = foldSample({
      title: "Développeur (H/F) React",
      location: "Toulouse (31)",
      body: "Next.js",
    });
    expect(folded.title).toBe("developpeur h f react");
    expect(folded.titleAndBody).toBe("developpeur h f react\nnext.js");
    expect(folded.location).toBe("toulouse 31");
    expect(entryMatches("développeu*", folded.title)).toBe(true);
    expect(entryMatches("/^31\\b/", folded.location)).toBe(false);
  });

  it("traite un élément invalide comme sans correspondance", () => {
    expect(entryMatches("/(sans fin/", "sans fin")).toBe(false);
  });
});
