import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { splitMarkdownSections } from "../src/domain/markdown-sections";
import {
  headingText,
  levelCell,
  parseSectionBody,
  serializeSectionBody,
} from "../src/domain/profile-structure";
import { profilePath } from "../src/paths";

const cv = splitMarkdownSections(readFileSync(profilePath("cv.md"), "utf8"));
const section = (title: string) => {
  const s = cv.sections.find((x) => x.title === title);
  if (!s) throw new Error(`Section absente : ${title}`);
  return parseSectionBody(s.title, s.body);
};

describe("structure du Profil (profile/cv.md)", () => {
  it.each(["Expérience", "Projets personnels", "Compétences", "Formation"])(
    "structure « %s » sans perte",
    (title) => {
      const s = cv.sections.find((x) => x.title === title);
      const parsed = section(title);
      expect(parsed.kind).not.toBe("text");
      expect(serializeSectionBody(parsed)).toBe(s?.body);
    },
  );

  it("lit les champs d'une expérience", () => {
    const exp = section("Expérience");
    if (exp.kind !== "entries") throw new Error("non structuré");
    const [first] = exp.entries;
    expect(first?.heading).toEqual({
      kind: "experience",
      organization: "Emprunte mon toutou",
      role: "Développeur front-end senior Next.js",
      period: "janv. 2024 – aujourd'hui",
    });
    expect(first?.note).toMatch(/^CDI de janvier 2024/);
    expect(first?.stack).toContain("Next.js (Pages Router)");
    // Les virgules entre parenthèses ne coupent pas un élément de stack.
    expect(first?.stack.find((x) => x.startsWith("API REST Symfony"))).toMatch(/bearer token ; le back/);
  });

  it("lit nom, année, lien et note d'un projet", () => {
    const projects = section("Projets personnels");
    if (projects.kind !== "entries") throw new Error("non structuré");
    const sim = projects.entries.find(
      (e) => e.heading.kind === "project" && e.heading.name.startsWith("Simulateur"),
    );
    expect(sim?.heading).toMatchObject({ year: "2026", note: "(non déployé)" });
    expect(sim?.heading.kind === "project" && sim.heading.link).toMatch(/^https:\/\/github\.com\//);
  });

  it("lit les niveaux de preuve et leur précision", () => {
    const skills = section("Compétences");
    if (skills.kind !== "skills") throw new Error("non structuré");
    const vitest = skills.rows.find((r) => r.skill === "Vitest");
    expect(vitest).toEqual({
      domain: "Tests",
      skill: "Vitest",
      levels: ["production", "perso"],
      precision: "tests de composants ; TDD avec Claude Code depuis 2026",
    });
  });
});

describe("repli sur le texte libre", () => {
  it("garde en texte une section dont la forme n'est pas reconnue", () => {
    expect(parseSectionBody("Compétences", "Liste libre").kind).toBe("text");
    expect(parseSectionBody("Formation", "- **2020** : Master\nSuite sur deux lignes").kind).toBe("text");
    expect(parseSectionBody("Synthèse", "- a\n- b").kind).toBe("text");
  });

  it("garde en texte un niveau de preuve inconnu", () => {
    const table = "| Domaine | Compétence | Niveau de preuve |\n|---|---|---|\n| Front | React | expert |";
    expect(parseSectionBody("Compétences", table).kind).toBe("text");
  });

  it("garde tel quel un titre d'entrée hors convention", () => {
    const body = "### Un titre sans séparateur\nTexte.";
    const parsed = parseSectionBody("Expérience", body);
    expect(parsed.kind === "entries" && parsed.entries[0]?.heading).toEqual({
      kind: "raw",
      text: "Un titre sans séparateur",
    });
    expect(serializeSectionBody(parsed)).toBe(body);
  });
});

describe("écriture", () => {
  it("range les niveaux dans l'ordre canonique", () => {
    expect(levelCell(["formation", "perso"], "")).toBe("perso, formation");
    expect(levelCell(["notions"], "stage")).toBe("notions (stage)");
  });

  it("recompose un titre de projet sans les champs vides", () => {
    expect(
      headingText({ kind: "project", name: "Portfolio", year: "", link: "https://x.dev", note: "" }),
    ).toBe("Portfolio · https://x.dev");
  });
});
