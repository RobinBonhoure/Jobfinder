import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { entryMatches } from "../src/domain/criteria";
import { joinMarkdownSections, splitMarkdownSections } from "../src/domain/markdown-sections";
import {
  CriteriaDocument,
  foldSample,
  IdentitySchema,
  invalidEntries,
  linesToList,
} from "../src/domain/profile";
import { formatJson } from "../src/json";
import { profilePath } from "../src/paths";
import { composeProfileText } from "../src/profile";

const identity = IdentitySchema.parse({
  name: "Robin Bonhoure",
  city: "Toulouse",
  email: "robin@example.com",
  website: "https://example.com",
  github: "https://github.com/example",
  linkedin: "https://www.linkedin.com/in/example/",
  languages: ["français (langue maternelle)", "anglais B2"],
});

describe("formatJson", () => {
  // Les fichiers écrits par l'app doivent rester conformes à `pnpm lint` (Biome les formate).
  it.each(["criteria.json", "identity.json"])("réécrit profile/%s à l'identique", (name) => {
    const raw = readFileSync(profilePath(name), "utf8");
    expect(formatJson(JSON.parse(raw))).toBe(raw);
  });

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

describe("Profil composé", () => {
  it("insère l'Identité après le préambule, avant la première section", () => {
    const text = composeProfileText(identity, "> Préambule.\n\n## Synthèse\n\nTexte.");
    expect(text).toBe(
      [
        "# Profil — Robin Bonhoure",
        "> Préambule.",
        "## Identité\n\n- Robin Bonhoure, Toulouse\n- robin@example.com · https://example.com · https://github.com/example · https://www.linkedin.com/in/example/\n- Langues : français (langue maternelle), anglais B2",
        "## Synthèse\n\nTexte.",
      ].join("\n\n"),
    );
  });

  it("place l'Identité en tête sans préambule", () => {
    expect(composeProfileText(identity, "## Synthèse")).toMatch(
      /^# Profil — Robin Bonhoure\n\n## Identité\n/,
    );
  });
});

describe("sections Markdown du Profil", () => {
  it("réécrit profile/cv.md à l'identique", () => {
    const raw = readFileSync(profilePath("cv.md"), "utf8");
    expect(joinMarkdownSections(splitMarkdownSections(raw))).toBe(raw);
  });

  it("sépare préambule et sections, sans couper sur ### ni dans un bloc de code", () => {
    const doc = splitMarkdownSections(
      "> Intro\n\n## A\n\n### A1\n\n  - x\n\n```md\n## pas un titre\n```\n## B\n",
    );
    expect(doc.preamble).toBe("> Intro");
    expect(doc.sections).toEqual([
      { title: "A", body: "### A1\n\n  - x\n\n```md\n## pas un titre\n```" },
      { title: "B", body: "" },
    ]);
  });

  it("recompose avec une ligne vide entre les blocs", () => {
    const text = joinMarkdownSections({ preamble: "", sections: [{ title: " A ", body: "\n\ntexte\n\n" }] });
    expect(text).toBe("## A\n\ntexte\n");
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
