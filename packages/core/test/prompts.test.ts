import { describe, expect, it } from "vitest";
import { parseStoredTailoredCv } from "../src/domain/cv";
import {
  COVER_LETTER_PROMPT_VERSION,
  EXTRACTION_PROMPT_VERSION,
  GENERAL_CV_PROMPT_VERSION,
  OUTREACH_PROMPT_VERSION,
  PROMPT_VERSION,
  TAILORED_CV_PROMPT_VERSION,
} from "../src/scoring/config";
import { loadPrompt, render } from "../src/scoring/prompt";

const VERSIONS = [
  PROMPT_VERSION,
  EXTRACTION_PROMPT_VERSION,
  OUTREACH_PROMPT_VERSION,
  COVER_LETTER_PROMPT_VERSION,
  TAILORED_CV_PROMPT_VERSION,
  GENERAL_CV_PROMPT_VERSION,
];

/** Variables d'offre fournies par loadOfferForWriting (lettre et CV ciblé). */
const OFFER_VARS = {
  title: "Développeur front-end React",
  company: "Acme",
  location: "Toulouse",
  remote_policy: "full remote",
  contract_type: "CDI",
  salary: "non communiqué",
  hook: "accroche",
  description: "description",
  extra: "aucune",
};

/** Variables passées par le code appelant : `render` jette si le prompt en attend une autre. */
const VARS: Record<string, Record<string, string>> = {
  [COVER_LETTER_PROMPT_VERSION]: { CV: "cv", SIGNATURE: "signature", ...OFFER_VARS },
  [TAILORED_CV_PROMPT_VERSION]: { CV: "cv", ...OFFER_VARS },
  [GENERAL_CV_PROMPT_VERSION]: { CV: "cv", language: "français (fr)" },
};

describe("prompts", () => {
  it.each(VERSIONS)("%s est bien formé", (version) => {
    const prompt = loadPrompt(version);
    expect(prompt.system.length).toBeGreaterThan(50);
    expect(prompt.user.length).toBeGreaterThan(10);
  });

  it.each(Object.keys(VARS))("%s consomme exactement les variables fournies par le code", (version) => {
    const vars = VARS[version] as Record<string, string>;
    const prompt = loadPrompt(version);
    const rendered = `${render(prompt.system, vars)}\n${render(prompt.user, vars)}`;
    expect(rendered).not.toMatch(/\{\{/);
  });

  it("une variable manquante est une erreur", () => {
    expect(() => render("{{absente}}", {})).toThrow(/absente/);
  });
});

describe("CV ciblé stocké", () => {
  const cv = {
    language: "fr",
    headline: "Développeur front-end React / Next.js",
    summary: "Résumé.",
    experiences: [
      {
        title: "Dev",
        company: "Acme",
        period: "2024 – aujourd'hui",
        context: null,
        bullets: ["a"],
        stack: ["React"],
      },
    ],
    projects: [],
    skills: [{ category: "Front", items: ["React"] }],
    education: [],
    languages: ["Français"],
    interests: [],
    gaps: [],
  };

  it("relit un CV valide", () => {
    expect(parseStoredTailoredCv(cv)?.headline).toBe(cv.headline);
  });

  it("ignore un CV absent ou d'un ancien format", () => {
    expect(parseStoredTailoredCv(null)).toBeNull();
    expect(parseStoredTailoredCv({ ...cv, language: "de" })).toBeNull();
  });
});
