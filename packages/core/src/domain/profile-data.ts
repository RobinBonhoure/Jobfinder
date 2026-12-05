import { z } from "zod";
import type { CvLanguage } from "./enums";
import type { Identity } from "./profile";

// Le Profil (profile/profile.json, ADR-012) : données structurées dont sortent, sans LLM, le CV imprimé
// et le texte lu par les LLM (scoring, lettres, messages).

/** Niveaux de preuve d'une compétence (GLOSSARY.md). */
export const PROOF_LEVELS = ["production", "perso", "formation", "notions"] as const;
export type ProofLevel = (typeof PROOF_LEVELS)[number];

export const proofLevelLabel: Record<ProofLevel, string> = {
  production: "Production",
  perso: "Perso",
  formation: "Formation",
  notions: "Notions",
};

const line = z.string().trim().min(1, "Ligne vide");
const free = z.string().trim();
/** Mois (`2024-01`) ou année seule (`2017`). */
const Month = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, "Date au format AAAA ou AAAA-MM");

/** Une ligne affichée ou non sur le CV (réalisation, centre d'intérêt). */
export const CvLineSchema = z.object({ text: line, onCv: z.boolean() });
export type CvLine = z.infer<typeof CvLineSchema>;

/** Une techno de la stack d'une expérience ou d'un projet. */
export const StackItemSchema = z.object({ name: line, onCv: z.boolean() });
export type StackItem = z.infer<typeof StackItemSchema>;

export const ExperienceSchema = z.object({
  company: z.string().trim().min(1, "Entreprise requise"),
  title: z.string().trim().min(1, "Intitulé requis"),
  start: Month,
  /** Vide : poste en cours. */
  end: z.union([Month, z.literal("")]),
  onCv: z.boolean(),
  /** Ligne imprimée sous l'intitulé (entreprise, produits, chiffres). */
  context: free,
  /** Pour les LLM seulement : contrat, équipe, détails. */
  notes: free,
  achievements: z.array(CvLineSchema),
  stack: z.array(StackItemSchema),
});
export type Experience = z.infer<typeof ExperienceSchema>;

export const ProjectSchema = z.object({
  name: z.string().trim().min(1, "Nom requis"),
  year: free,
  url: z.union([z.url("URL invalide"), z.literal("")]),
  onCv: z.boolean(),
  /** Imprimée sur le CV. */
  description: free,
  /** Pour les LLM seulement. */
  notes: free,
  stack: z.array(StackItemSchema),
});
export type Project = z.infer<typeof ProjectSchema>;

/** Compétence du tableau lu par les LLM, avec son niveau de preuve. */
export const SkillSchema = z.object({
  category: free,
  name: z.string().trim().min(1, "Compétence vide"),
  levels: z.array(z.enum(PROOF_LEVELS)).min(1, "Au moins un niveau de preuve"),
  precision: free,
});
export type Skill = z.infer<typeof SkillSchema>;

/** Groupe de compétences imprimé sur le CV. */
export const CvSkillGroupSchema = z.object({
  category: z.string().trim().min(1, "Nom de groupe requis"),
  items: z.array(line),
});
export type CvSkillGroup = z.infer<typeof CvSkillGroupSchema>;

export const EducationSchema = z.object({
  year: free,
  title: z.string().trim().min(1, "Intitulé requis"),
  school: free,
  /** Pour les LLM seulement. */
  notes: free,
  onCv: z.boolean(),
});
export type Education = z.infer<typeof EducationSchema>;

export const ProfileDataSchema = z.object({
  /** Titre sous le nom, sur le CV. */
  headline: z.string().trim().min(1, "Titre du CV requis").max(80, "Titre trop long (80 caractères)"),
  /** Accroche du CV. */
  summary: z.string().trim().max(600, "Accroche trop longue (600 caractères)"),
  cvSkills: z.array(CvSkillGroupSchema),
  /** Conditions recherchées (LLM). */
  search: z.array(line),
  /** Synthèse (LLM). */
  highlights: z.array(line),
  experiences: z.array(ExperienceSchema),
  projects: z.array(ProjectSchema),
  skills: z.array(SkillSchema),
  education: z.array(EducationSchema),
  interests: z.array(CvLineSchema),
  /** Parcours et reconversion (LLM). */
  story: free,
  qualities: free,
  /** Consignes pour les générateurs (LLM). */
  rules: z.array(line),
});
export type ProfileData = z.infer<typeof ProfileDataSchema>;

/** Écarte ce qu'un formulaire laisse vide pendant la saisie (lignes, technos, compétences sans nom). */
export function cleanProfileData(p: ProfileData): ProfileData {
  const lines = (list: string[]) => list.map((l) => l.trim()).filter(Boolean);
  const cvLines = (list: CvLine[]) => list.filter((l) => l.text.trim());
  const stack = (list: StackItem[]) => list.filter((s) => s.name.trim());
  return {
    ...p,
    cvSkills: p.cvSkills
      .map((g) => ({ ...g, items: lines(g.items) }))
      .filter((g) => g.category.trim() || g.items.length > 0),
    search: lines(p.search),
    highlights: lines(p.highlights),
    experiences: p.experiences.map((e) => ({
      ...e,
      achievements: cvLines(e.achievements),
      stack: stack(e.stack),
    })),
    projects: p.projects.map((pr) => ({ ...pr, stack: stack(pr.stack) })),
    skills: p.skills.filter((s) => s.name.trim()),
    interests: cvLines(p.interests),
    rules: lines(p.rules),
  };
}

// ---------------------------------------------------------------------------------------------
// Périodes

const MONTHS: Record<CvLanguage, string[]> = {
  fr: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
  en: ["Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."],
};
const PRESENT: Record<CvLanguage, string> = { fr: "aujourd'hui", en: "present" };

const monthName = (value: string, language: CvLanguage) => {
  const m = Number(value.slice(5, 7));
  return m ? (MONTHS[language][m - 1] ?? "") : "";
};

/**
 * « 2024 – aujourd'hui » (style `years`, celui du CV) ou « janv. 2024 – aujourd'hui » (style `months`).
 * Une période dans une seule année : « 2019 », ou « avr. – juil. 2019 ».
 */
export function formatPeriod(
  start: string,
  end: string,
  language: CvLanguage,
  style: "years" | "months",
): string {
  const startYear = start.slice(0, 4);
  const endYear = end.slice(0, 4);
  if (style === "years") {
    if (!end) return `${startYear} – ${PRESENT[language]}`;
    return startYear === endYear ? startYear : `${startYear} – ${endYear}`;
  }
  const withMonth = (value: string) =>
    [monthName(value, language), value.slice(0, 4)].filter(Boolean).join(" ");
  if (!end) return `${withMonth(start)} – ${PRESENT[language]}`;
  if (startYear === endYear) {
    const [a, b] = [monthName(start, language), monthName(end, language)];
    return a && b && a !== b ? `${a} – ${b} ${startYear}` : withMonth(start);
  }
  return `${withMonth(start)} – ${withMonth(end)}`;
}

// ---------------------------------------------------------------------------------------------
// CV

/** Contenu d'un CV, mis en page par le gabarit fixe (cv-sheet). L'Identité est passée à part. */
export interface CvContent {
  language: CvLanguage;
  headline: string;
  summary: string;
  experiences: Array<{
    title: string;
    company: string;
    period: string;
    context: string | null;
    bullets: string[];
    stack: string[];
  }>;
  projects: Array<{
    name: string;
    period: string | null;
    url: string | null;
    description: string;
    stack: string[];
  }>;
  skills: Array<{ category: string; items: string[] }>;
  education: Array<{ period: string; title: string; school: string }>;
  languages: string[];
  interests: string[];
}

/** Traductions figées du CV : texte français → texte anglais (profile/cv-translations.en.json). */
export const CvTranslationsSchema = z.record(z.string(), z.string());
export type CvTranslations = z.infer<typeof CvTranslationsSchema>;

/**
 * Le CV d'une langue, construit tel quel à partir du Profil : même entrée, même CV. En anglais, chaque texte
 * passe par les traductions figées ; un texte sans traduction reste en français et figure dans `missing`
 * (dans l'ordre du CV). Les noms d'entreprise et les technos ne se traduisent pas.
 */
export function buildCv(
  profile: ProfileData,
  identity: Identity,
  language: CvLanguage,
  translations: CvTranslations = {},
): { cv: CvContent; missing: string[] } {
  const missing = new Set<string>();
  const t = (text: string) => {
    if (language === "fr" || !text) return text;
    const translated = translations[text];
    if (translated?.trim()) return translated;
    missing.add(text);
    return text;
  };
  const onCv = <T extends { onCv: boolean }>(list: T[]) => list.filter((item) => item.onCv);
  const names = (stack: StackItem[]) => onCv(stack).map((s) => s.name);

  const cv: CvContent = {
    language,
    headline: t(profile.headline),
    summary: t(profile.summary),
    skills: profile.cvSkills.map((g) => ({ category: t(g.category), items: g.items.map(t) })),
    experiences: onCv(profile.experiences).map((e) => ({
      title: t(e.title),
      company: e.company,
      period: formatPeriod(e.start, e.end, language, "years"),
      context: e.context ? t(e.context) : null,
      bullets: onCv(e.achievements).map((a) => t(a.text)),
      stack: names(e.stack),
    })),
    projects: onCv(profile.projects).map((p) => ({
      name: t(p.name),
      period: p.year || null,
      url: p.url || null,
      description: t(p.description),
      stack: names(p.stack),
    })),
    education: onCv(profile.education).map((e) => ({
      period: e.year,
      title: t(e.title),
      school: t(e.school),
    })),
    languages: identity.languages.map(t),
    interests: onCv(profile.interests).map((i) => t(i.text)),
  };
  return { cv, missing: [...missing] };
}

/** Textes du CV à traduire en anglais, dans l'ordre du CV. */
export const cvTexts = (profile: ProfileData, identity: Identity): string[] =>
  buildCv(profile, identity, "en").missing;

/** Ne garde que les traductions des textes actuels du CV, dans leur ordre (les autres sont périmées). */
export function pruneCvTranslations(translations: CvTranslations, texts: string[]): CvTranslations {
  const kept: CvTranslations = {};
  for (const text of texts) {
    const value = translations[text]?.trim();
    if (value) kept[text] = value;
  }
  return kept;
}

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

export const cvLanguageLabel: Record<CvLanguage, string> = { fr: "Français", en: "Anglais" };

// ---------------------------------------------------------------------------------------------
// Texte lu par les LLM

const PREAMBLE = [
  "> Source de vérité unique pour le scoring, les lettres de motivation et les messages.",
  "> Tout ce qui n'est pas écrit ici n'existe pas pour les générateurs. Chaque compétence porte un **niveau de preuve** :",
  "> **production** (utilisé en entreprise sur un produit livré) · **perso** (projets personnels) · **formation** (exercices de formation uniquement) · **notions**.",
].join("\n");

const bullets = (list: string[]) => list.map((l) => `- ${l}`).join("\n");
const stackLine = (stack: StackItem[]) =>
  stack.length > 0 ? `Stack : ${stack.map((s) => s.name).join(", ")}.` : "";
const section = (title: string, ...body: string[]) => {
  const content = body.filter(Boolean).join("\n\n");
  return content ? `## ${title}\n\n${content}` : "";
};

function identitySection(i: Identity): string {
  return [
    "## Identité",
    "",
    `- ${i.name}, ${i.city}`,
    `- ${[i.email, i.website, i.github, i.linkedin].join(" · ")}`,
    `- Langues : ${i.languages.join(", ")}`,
  ].join("\n");
}

function experienceText(e: Experience): string {
  const heading = `### ${e.company} — ${e.title} · ${formatPeriod(e.start, e.end, "fr", "months")}`;
  const achievements =
    e.achievements.length > 0 ? `Réalisations :\n${bullets(e.achievements.map((a) => a.text))}` : "";
  return [heading, [e.context, e.notes].filter(Boolean).join("\n"), achievements, stackLine(e.stack)]
    .filter(Boolean)
    .join("\n\n");
}

function projectText(p: Project): string {
  const heading = `### ${[p.name, p.year, p.url].filter(Boolean).join(" · ")}`;
  return [heading, [p.description, p.notes].filter(Boolean).join("\n"), stackLine(p.stack)]
    .filter(Boolean)
    .join("\n\n");
}

function skillsTable(skills: Skill[]): string {
  if (skills.length === 0) return "";
  const cell = (s: string) => s.replace(/\|/g, "/");
  const rows = skills.map((s) => {
    const level = s.levels.join(", ") + (s.precision ? ` (${s.precision})` : "");
    return `| ${cell(s.category)} | ${cell(s.name)} | ${cell(level)} |`;
  });
  return ["| Domaine | Compétence | Niveau de preuve |", "|---|---|---|", ...rows].join("\n");
}

function educationLine(e: Education): string {
  const head = e.year ? `**${e.year}** : ` : "";
  return `- ${head}${[e.title, e.school].filter(Boolean).join(", ")}.${e.notes ? ` ${e.notes}` : ""}`;
}

/** Texte du Profil lu par les LLM, composé à partir de l'Identité et de profile/profile.json. */
export function composeProfileText(identity: Identity, p: ProfileData): string {
  return [
    `# Profil — ${identity.name}`,
    PREAMBLE,
    identitySection(identity),
    section("Conditions recherchées", bullets(p.search)),
    section("Titre et accroche du CV", `Titre : ${p.headline}`, p.summary),
    section("Synthèse", bullets(p.highlights)),
    section("Expérience", ...p.experiences.map(experienceText)),
    section("Projets personnels", ...p.projects.map(projectText)),
    section("Compétences", skillsTable(p.skills)),
    section("Formation", p.education.map(educationLine).join("\n")),
    section("Parcours et reconversion", p.story),
    section("Centres d'intérêt", bullets(p.interests.map((i) => i.text))),
    section("Qualités", p.qualities),
    section("Consignes pour les générateurs", bullets(p.rules)),
  ]
    .filter(Boolean)
    .join("\n\n");
}
