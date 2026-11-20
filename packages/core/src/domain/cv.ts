import { z } from "zod";
import { CV_LANGUAGES, type CvLanguage } from "./enums";

/**
 * Contenu d'un CV (ciblé ou général), produit par le LLM à partir du Profil et mis en page par un gabarit fixe.
 * L'Identité (nom, contacts) n'en fait pas partie : elle vient de profile/identity.json, jamais du modèle.
 */
export const CvContentSchema = z.object({
  language: z.enum(CV_LANGUAGES),
  headline: z.string(),
  summary: z.string(),
  experiences: z.array(
    z.object({
      title: z.string(),
      company: z.string(),
      period: z.string(),
      context: z.string().nullable(),
      bullets: z.array(z.string()),
      stack: z.array(z.string()),
    }),
  ),
  projects: z.array(
    z.object({
      name: z.string(),
      period: z.string().nullable(),
      url: z.string().nullable(),
      description: z.string(),
      stack: z.array(z.string()),
    }),
  ),
  skills: z.array(z.object({ category: z.string(), items: z.array(z.string()) })),
  education: z.array(z.object({ period: z.string(), title: z.string(), school: z.string() })),
  languages: z.array(z.string()),
  interests: z.array(z.string()),
});
export type CvContent = z.infer<typeof CvContentSchema>;

/** CV ciblé : le contenu, plus les exigences de l'offre absentes du Profil. */
export const TailoredCvSchema = CvContentSchema.extend({
  /** Exigences de l'offre absentes du Profil : à préparer pour l'entretien, jamais imprimées. */
  gaps: z.array(z.string()),
});
export type TailoredCv = z.infer<typeof TailoredCvSchema>;

/** CV général : sans offre, donc sans écarts à préparer. */
export const GeneralCvSchema = CvContentSchema;
export type GeneralCv = CvContent;

export const cvLanguageLabel: Record<CvLanguage, string> = { fr: "Français", en: "Anglais" };

export const cvHeadings = {
  fr: {
    experience: "Expérience",
    projects: "Projets",
    skills: "Compétences",
    education: "Formation",
    languages: "Langues",
    interests: "Centres d'intérêt",
  },
  en: {
    experience: "Experience",
    projects: "Projects",
    skills: "Skills",
    education: "Education",
    languages: "Languages",
    interests: "Interests",
  },
} as const satisfies Record<CvLanguage, Record<string, string>>;

/** Relit un CV ciblé stocké en base (jsonb) : null s'il est absent ou d'un ancien format. */
export function parseStoredTailoredCv(value: unknown): TailoredCv | null {
  const parsed = TailoredCvSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** Relit un CV général stocké en base (jsonb) : null s'il est absent ou d'un ancien format. */
export function parseStoredGeneralCv(value: unknown): GeneralCv | null {
  const parsed = GeneralCvSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
