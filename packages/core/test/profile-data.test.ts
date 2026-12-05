import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { IdentitySchema } from "../src/domain/profile";
import {
  buildCv,
  CvTranslationsSchema,
  cleanProfileData,
  composeProfileText,
  cvTexts,
  formatPeriod,
  type ProfileData,
  ProfileDataSchema,
  pruneCvTranslations,
} from "../src/domain/profile-data";
import { profilePath } from "../src/paths";

const identity = IdentitySchema.parse({
  name: "Robin Bonhoure",
  city: "Toulouse",
  email: "robin@example.com",
  website: "https://example.com",
  github: "https://github.com/example",
  linkedin: "https://www.linkedin.com/in/example/",
  languages: ["Français (langue maternelle)"],
});

const profile: ProfileData = {
  headline: "Développeur front-end",
  summary: "Accroche.",
  cvSkills: [{ category: "Front", items: ["React"] }],
  search: ["CDI"],
  highlights: ["Synthèse"],
  experiences: [
    {
      company: "Acme",
      title: "Lead dev",
      start: "2024-01",
      end: "",
      onCv: true,
      context: "Startup.",
      notes: "CDI puis freelance.",
      achievements: [
        { text: "Sur le CV", onCv: true },
        { text: "Pour l'IA", onCv: false },
      ],
      stack: [
        { name: "Next.js", onCv: true },
        { name: "Jira", onCv: false },
      ],
    },
    {
      company: "Labo",
      title: "Stage",
      start: "2019-04",
      end: "2019-07",
      onCv: false,
      context: "",
      notes: "",
      achievements: [],
      stack: [],
    },
  ],
  projects: [],
  skills: [{ category: "Front", name: "React", levels: ["production"], precision: "" }],
  education: [{ year: "2020", title: "Master 1", school: "UPS", notes: "", onCv: true }],
  interests: [{ text: "Échecs", onCv: true }],
  story: "Parcours.",
  qualities: "Curieux.",
  rules: ["Ne rien inventer."],
};

describe("profile/profile.json", () => {
  it("est un Profil valide", () => {
    const raw = readFileSync(profilePath("profile.json"), "utf8");
    expect(ProfileDataSchema.safeParse(JSON.parse(raw)).success).toBe(true);
  });

  it("a une traduction anglaise pour chaque texte du CV", () => {
    const data = ProfileDataSchema.parse(JSON.parse(readFileSync(profilePath("profile.json"), "utf8")));
    const realIdentity = IdentitySchema.parse(JSON.parse(readFileSync(profilePath("identity.json"), "utf8")));
    const translations = CvTranslationsSchema.parse(
      JSON.parse(readFileSync(profilePath("cv-translations.en.json"), "utf8")),
    );
    expect(buildCv(data, realIdentity, "en", translations).missing).toEqual([]);
  });
});

describe("périodes", () => {
  it("formate en années pour le CV", () => {
    expect(formatPeriod("2024-01", "", "fr", "years")).toBe("2024 – aujourd'hui");
    expect(formatPeriod("2024-01", "", "en", "years")).toBe("2024 – present");
    expect(formatPeriod("2021-08", "2023-08", "fr", "years")).toBe("2021 – 2023");
    expect(formatPeriod("2017", "2017", "fr", "years")).toBe("2017");
  });

  it("formate en mois pour les LLM", () => {
    expect(formatPeriod("2024-01", "", "fr", "months")).toBe("janv. 2024 – aujourd'hui");
    expect(formatPeriod("2019-04", "2019-07", "fr", "months")).toBe("avr. – juil. 2019");
    expect(formatPeriod("2021-08", "2023-08", "fr", "months")).toBe("août 2021 – août 2023");
    expect(formatPeriod("2017", "2017", "fr", "months")).toBe("2017");
  });
});

describe("CV construit sans LLM", () => {
  it("reprend tels quels les éléments cochés « sur le CV »", () => {
    const { cv, missing } = buildCv(profile, identity, "fr");
    expect(missing).toEqual([]);
    expect(cv.headline).toBe("Développeur front-end");
    expect(cv.experiences).toEqual([
      {
        title: "Lead dev",
        company: "Acme",
        period: "2024 – aujourd'hui",
        context: "Startup.",
        bullets: ["Sur le CV"],
        stack: ["Next.js"],
      },
    ]);
    expect(cv.education).toEqual([{ period: "2020", title: "Master 1", school: "UPS" }]);
    expect(cv.languages).toEqual(["Français (langue maternelle)"]);
    expect(cv.interests).toEqual(["Échecs"]);
  });

  it("donne le même CV à chaque appel", () => {
    expect(buildCv(profile, identity, "fr")).toEqual(buildCv(profile, identity, "fr"));
  });

  it("traduit en anglais avec les traductions figées et signale les textes manquants", () => {
    const { cv, missing } = buildCv(profile, identity, "en", {
      "Lead dev": "Lead developer",
      Échecs: "Chess",
    });
    expect(cv.experiences[0]?.title).toBe("Lead developer");
    expect(cv.experiences[0]?.company).toBe("Acme");
    expect(cv.experiences[0]?.period).toBe("2024 – present");
    expect(cv.interests).toEqual(["Chess"]);
    expect(cv.headline).toBe("Développeur front-end");
    expect(missing).toContain("Développeur front-end");
    expect(missing).not.toContain("Lead dev");
  });

  it("ne garde que les traductions des textes actuels, dans l'ordre du CV", () => {
    const texts = cvTexts(profile, identity);
    expect(texts[0]).toBe("Développeur front-end");
    const pruned = pruneCvTranslations({ Échecs: "Chess", Ancien: "Old", "Lead dev": "Lead" }, texts);
    expect(Object.keys(pruned)).toEqual(["Lead dev", "Échecs"]);
  });
});

describe("Profil lu par les LLM", () => {
  const text = composeProfileText(identity, profile);

  it("commence par le titre, le préambule et l'Identité", () => {
    expect(text).toMatch(/^# Profil — Robin Bonhoure\n\n> Source de vérité/);
    expect(text).toContain("## Identité\n\n- Robin Bonhoure, Toulouse");
  });

  it("contient tout, y compris ce qui n'est pas sur le CV", () => {
    expect(text).toContain("### Acme — Lead dev · janv. 2024 – aujourd'hui");
    expect(text).toContain("CDI puis freelance.");
    expect(text).toContain("- Pour l'IA");
    expect(text).toContain("Stack : Next.js, Jira.");
    expect(text).toContain("### Labo — Stage · avr. – juil. 2019");
    expect(text).toContain("| Front | React | production |");
    expect(text).toContain("## Consignes pour les générateurs\n\n- Ne rien inventer.");
  });
});

describe("nettoyage avant enregistrement", () => {
  it("écarte les lignes et technos laissées vides", () => {
    const cleaned = cleanProfileData({
      ...profile,
      search: ["CDI", "  "],
      interests: [{ text: "", onCv: true }],
      cvSkills: [{ category: "", items: [""] }],
    });
    expect(cleaned.search).toEqual(["CDI"]);
    expect(cleaned.interests).toEqual([]);
    expect(cleaned.cvSkills).toEqual([]);
  });
});
