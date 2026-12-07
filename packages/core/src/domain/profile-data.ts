import { z } from "zod";
import { DomainError } from "./action-result";
import { CV_LANGUAGES, type CvLanguage } from "./enums";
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

type FieldPath = Array<string | number>;

/**
 * D'où vient un texte du CV : fichier, chemin dans ce fichier, et s'il passe par les traductions figées
 * (une retouche du CV anglais va alors dans les traductions, pas dans le Profil).
 */
export interface CvFieldSource {
  file: "profile" | "identity";
  path: FieldPath;
  translated: boolean;
}

/**
 * Le CV d'une langue, construit tel quel à partir du Profil : même entrée, même CV. En anglais, chaque texte
 * passe par les traductions figées ; un texte sans traduction reste en français et figure dans `missing`
 * (dans l'ordre du CV). Les noms d'entreprise et les technos ne se traduisent pas.
 * `sources` associe chaque texte modifiable du CV (clé : son chemin dans `cv`, ex. `experiences.0.bullets.1`)
 * à son origine ; les périodes et les liens, calculés, n'y figurent pas.
 */
export function buildCv(
  profile: ProfileData,
  identity: Identity,
  language: CvLanguage,
  translations: CvTranslations = {},
): { cv: CvContent; missing: string[]; sources: Record<string, CvFieldSource> } {
  const missing = new Set<string>();
  const sources: Record<string, CvFieldSource> = {};
  const t = (text: string) => {
    if (language === "fr" || !text) return text;
    const translated = translations[text];
    if (translated?.trim()) return translated;
    missing.add(text);
    return text;
  };
  /** Texte du Profil traduit en anglais (`tr`) ou imprimé tel quel (`raw`), dont on retient l'origine. */
  const tr = (key: string, path: FieldPath, text: string, file: CvFieldSource["file"] = "profile") => {
    sources[key] = { file, path, translated: true };
    return t(text);
  };
  const raw = (key: string, path: FieldPath, text: string) => {
    sources[key] = { file: "profile", path, translated: false };
    return text;
  };
  /** Éléments `onCv`, avec leur rang dans le Profil (le CV n'en garde qu'une partie). */
  const shown = <T extends { onCv: boolean }>(list: T[]) =>
    list.flatMap((item, index) => (item.onCv ? [{ item, index }] : []));
  const names = (key: string, path: FieldPath, stack: StackItem[]) =>
    shown(stack).map(({ item, index }, n) => raw(`${key}.${n}`, [...path, index, "name"], item.name));

  const cv: CvContent = {
    language,
    headline: tr("headline", ["headline"], profile.headline),
    summary: tr("summary", ["summary"], profile.summary),
    skills: profile.cvSkills.map((g, i) => ({
      category: tr(`skills.${i}.category`, ["cvSkills", i, "category"], g.category),
      items: g.items.map((item, j) => tr(`skills.${i}.items.${j}`, ["cvSkills", i, "items", j], item)),
    })),
    experiences: shown(profile.experiences).map(({ item: e, index }, k) => {
      const key = `experiences.${k}`;
      const at = ["experiences", index];
      return {
        title: tr(`${key}.title`, [...at, "title"], e.title),
        company: raw(`${key}.company`, [...at, "company"], e.company),
        period: formatPeriod(e.start, e.end, language, "years"),
        context: e.context ? tr(`${key}.context`, [...at, "context"], e.context) : null,
        bullets: shown(e.achievements).map(({ item: a, index: ai }, n) =>
          tr(`${key}.bullets.${n}`, [...at, "achievements", ai, "text"], a.text),
        ),
        stack: names(`${key}.stack`, [...at, "stack"], e.stack),
      };
    }),
    projects: shown(profile.projects).map(({ item: p, index }, k) => {
      const key = `projects.${k}`;
      const at = ["projects", index];
      return {
        name: tr(`${key}.name`, [...at, "name"], p.name),
        period: p.year ? raw(`${key}.period`, [...at, "year"], p.year) : null,
        url: p.url || null,
        description: tr(`${key}.description`, [...at, "description"], p.description),
        stack: names(`${key}.stack`, [...at, "stack"], p.stack),
      };
    }),
    education: shown(profile.education).map(({ item: e, index }, k) => ({
      period: raw(`education.${k}.period`, ["education", index, "year"], e.year),
      title: tr(`education.${k}.title`, ["education", index, "title"], e.title),
      school: tr(`education.${k}.school`, ["education", index, "school"], e.school),
    })),
    languages: identity.languages.map((l, i) => tr(`languages.${i}`, ["languages", i], l, "identity")),
    interests: shown(profile.interests).map(({ item, index }, k) =>
      tr(`interests.${k}`, ["interests", index, "text"], item.text),
    ),
  };
  return { cv, missing: [...missing], sources };
}

// ---------------------------------------------------------------------------------------------
// Retouche d'un texte sur la feuille du CV

/** Un texte retouché sur la feuille : `previous` est le texte affiché à l'ouverture (détecte un CV périmé). */
export const CvEditSchema = z.object({
  language: z.enum(CV_LANGUAGES),
  field: z.string().regex(/^[a-z]+(\.[a-z0-9]+)*$/i, "Champ du CV invalide"),
  previous: z.string(),
  text: z.string(),
});
export type CvEdit = z.infer<typeof CvEditSchema>;

/** Texte enregistré (espaces normalisés) et fichier modifié : Profil, Identité ou traductions (null : inchangé). */
export interface CvEditResult {
  text: string;
  change:
    | { file: "profile"; profile: ProfileData; lostTranslation: boolean }
    | { file: "identity"; identity: Identity; lostTranslation: boolean }
    | { file: "translations"; translations: CvTranslations }
    | null;
}

function getAt(root: unknown, path: FieldPath): unknown {
  let node = root;
  for (const key of path) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string | number, unknown>)[key];
  }
  return node;
}

function setAt<T extends object>(root: T, path: FieldPath, value: string): T {
  const copy = structuredClone(root);
  const parent = getAt(copy, path.slice(0, -1));
  const last = path.at(-1);
  if (parent === null || typeof parent !== "object" || last === undefined)
    throw new DomainError("VALIDATION", "Champ du CV introuvable dans le Profil");
  (parent as Record<string | number, unknown>)[last] = value;
  return copy;
}

/**
 * Applique un texte retouché sur la feuille à sa source : sur le CV français (ou pour un texte non traduit),
 * le Profil ou l'Identité ; sur le CV anglais, la traduction figée du texte français. Refuse un texte vide
 * (on retire un élément en le décochant dans le Profil) et un CV qui a changé depuis son ouverture.
 */
export function applyCvEdit(
  edit: CvEdit,
  profile: ProfileData,
  identity: Identity,
  translations: CvTranslations,
): CvEditResult {
  const { cv, sources } = buildCv(profile, identity, edit.language, translations);
  const source = sources[edit.field];
  if (!source) throw new DomainError("VALIDATION", "Ce texte du CV ne se modifie pas ici");
  const shown = getAt(cv, edit.field.split("."));
  if (shown !== edit.previous)
    throw new DomainError("CONFLICT", "Le CV a changé depuis son ouverture : recharge la page.");
  const text = edit.text.replace(/\s+/g, " ").trim();
  if (!text)
    throw new DomainError("VALIDATION", "Texte vide : pour retirer cet élément, décoche-le dans le Profil.");
  if (text === shown) return { text, change: null };

  const root = source.file === "profile" ? profile : identity;
  const french = getAt(root, source.path);
  if (typeof french !== "string")
    throw new DomainError("VALIDATION", "Champ du CV introuvable dans le Profil");
  if (edit.language === "en" && source.translated) {
    if (!french) throw new DomainError("VALIDATION", "Écris d'abord le texte français dans le Profil.");
    return { text, change: { file: "translations", translations: { ...translations, [french]: text } } };
  }
  const lostTranslation = source.translated && Boolean(translations[french]?.trim());
  return {
    text,
    change:
      source.file === "profile"
        ? { file: "profile", profile: setAt(profile, source.path, text), lostTranslation }
        : { file: "identity", identity: setAt(identity, source.path, text), lostTranslation },
  };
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
