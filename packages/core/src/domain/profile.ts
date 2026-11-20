import { z } from "zod";
import { REMOTE_SCOPES, type RemoteScope } from "./enums";
import { fold } from "./text";

/** Identité de Robin (profile/identity.json) : en-têtes de CV, signatures, et début du Profil lu par les LLM. */
export const IdentitySchema = z.object({
  name: z.string().trim().min(2, "Nom requis").max(100),
  city: z.string().trim().min(2, "Ville requise").max(100),
  email: z.email("E-mail invalide"),
  website: z.url("URL du site invalide"),
  github: z.url("URL GitHub invalide"),
  linkedin: z.url("URL LinkedIn invalide"),
  languages: z.array(z.string().trim().min(1)).min(1, "Au moins une langue").max(10),
});
export type Identity = z.infer<typeof IdentitySchema>;

/** Critères de filtrage. Motifs = expressions régulières appliquées à du texte « plié » (minuscules, sans accents). */
export const FilterCriteria = z.object({
  roleTitlePatterns: z.array(z.string()).min(1, "Au moins un motif de titre"),
  requiredStack: z.array(z.string()).min(1, "Au moins une techno requise"),
  preferredStack: z.array(z.string()).default([]),
  titleExclusions: z.array(z.string()).default([]),
  descriptionExclusions: z.array(z.string()).default([]),
  seniorityTitleExclusions: z.array(z.string()).default([]),
  companyExclusions: z.array(z.string()).default([]),
  /** Localisations « chez Robin » : bonus, et hybride/présentiel signalé au lieu d'être rejeté. */
  localLocations: z.array(z.string()).default([]),
  rejectRemoteScopes: z.array(z.enum(REMOTE_SCOPES)).default(["other"]),
});
export type FilterCriteria = z.infer<typeof FilterCriteria>;

/** Le fichier profile/criteria.json : les critères, plus des notes libres (`$comment`). */
export const CriteriaDocument = FilterCriteria.extend({ $comment: z.string().max(5000).default("") });
export type CriteriaDocument = z.infer<typeof CriteriaDocument>;

/** Compile un motif comme le fait le filtre. */
export const compilePattern = (pattern: string) => new RegExp(pattern, "i");

/** Listes de motifs (regex). `companyExclusions` n'en fait pas partie : ce sont des noms d'entreprise. */
export const CRITERIA_PATTERN_FIELDS = [
  "roleTitlePatterns",
  "requiredStack",
  "preferredStack",
  "titleExclusions",
  "descriptionExclusions",
  "seniorityTitleExclusions",
  "localLocations",
] as const satisfies ReadonlyArray<keyof FilterCriteria>;
export type CriteriaPatternField = (typeof CRITERIA_PATTERN_FIELDS)[number];

export type CriteriaListField = CriteriaPatternField | "companyExclusions";

/** Ce que le filtre fait d'une correspondance (evaluate.ts) : garder, écarter, ou moduler le pré-score. */
export type CriteriaEffect = "require" | "exclude" | "bonus" | "malus" | "local";

/** Texte d'offre auquel le filtre applique la liste (evaluate.ts), `null` pour les noms d'entreprise. */
export type CriteriaTarget = "title" | "body" | "titleAndBody" | "location";

/** Ordre d'affichage, explication et application de chaque liste, telle que le filtre l'applique. */
export const criteriaListInfo: Record<
  CriteriaListField,
  { label: string; help: string; effect: CriteriaEffect; target: CriteriaTarget | null }
> = {
  roleTitlePatterns: {
    label: "Titres de poste",
    help: "L'offre est écartée si son titre ne correspond à aucun de ces motifs.",
    effect: "require",
    target: "title",
  },
  requiredStack: {
    label: "Stack requise",
    help: "L'offre est écartée si aucun de ces motifs n'apparaît dans le titre ou la description. Chaque correspondance relève le pré-score.",
    effect: "require",
    target: "titleAndBody",
  },
  titleExclusions: {
    label: "Exclusions sur le titre",
    help: "L'offre est écartée si son titre correspond à l'un de ces motifs.",
    effect: "exclude",
    target: "title",
  },
  seniorityTitleExclusions: {
    label: "Séniorité exclue",
    help: "L'offre est écartée si son titre correspond à l'un de ces motifs (junior, stage…).",
    effect: "exclude",
    target: "title",
  },
  companyExclusions: {
    label: "Entreprises exclues",
    help: "Noms d'entreprise (pas des motifs), comparés sans casse ni forme juridique.",
    effect: "exclude",
    target: null,
  },
  preferredStack: {
    label: "Stack appréciée",
    help: "Ne rejette rien : chaque correspondance (2 au plus) relève le pré-score.",
    effect: "bonus",
    target: "titleAndBody",
  },
  descriptionExclusions: {
    label: "Signaux négatifs dans la description",
    help: "Ne rejette rien : chaque correspondance (4 au plus) abaisse le pré-score.",
    effect: "malus",
    target: "body",
  },
  localLocations: {
    label: "Localisations proches",
    help: "Une offre hybride ou sur site localisée ici est gardée et signalée au lieu d'être écartée ; en full remote, petit bonus.",
    effect: "local",
    target: "location",
  },
};

export const CRITERIA_LIST_FIELDS = Object.keys(criteriaListInfo) as CriteriaListField[];

/** Groupes d'affichage des critères, par effet. */
export const CRITERIA_GROUPS: ReadonlyArray<{ title: string; help: string; effects: CriteriaEffect[] }> = [
  {
    title: "Pour être gardée",
    help: "Chaque liste doit avoir au moins une correspondance.",
    effects: ["require"],
  },
  { title: "Écartée si", help: "Une seule correspondance suffit à écarter l'offre.", effects: ["exclude"] },
  {
    title: "Pré-score",
    help: "Ne rejette rien : ordonne les offres avant le score LLM.",
    effects: ["bonus", "malus"],
  },
  { title: "Localisation", help: "Remote et proximité.", effects: ["local"] },
];

/** Échantillon d'offre du testeur de critères. */
export interface CriteriaSample {
  title: string;
  location: string;
  body: string;
}

/** Textes pliés, comme le filtre les compare. */
export function foldSample(sample: CriteriaSample): Record<CriteriaTarget, string> {
  const title = fold(sample.title);
  const body = fold(sample.body);
  return {
    title,
    body,
    titleAndBody: `${title}
${body}`,
    location: fold(sample.location),
  };
}

/** Le motif correspond-il au texte plié ? `false` si le motif est invalide. */
export function patternMatches(pattern: string, folded: string): boolean {
  try {
    return compilePattern(pattern).test(folded);
  } catch {
    return false;
  }
}

export const remoteScopeLabel: Record<RemoteScope, string> = {
  france: "France",
  europe: "Europe",
  worldwide: "Monde entier",
  other: "Autre pays (hors France)",
  unknown: "Non précisé",
};

/** Raison pour laquelle le motif ne compile pas, ou `null`. */
export function patternError(pattern: string): string | null {
  try {
    compilePattern(pattern);
    return null;
  } catch (err) {
    return err instanceof Error
      ? err.message.replace(/^Invalid regular expression: (?:\/.*\/[a-z]*: )?/, "")
      : "motif invalide";
  }
}

/** Motifs invalides, avec le libellé de la liste et le numéro de ligne (1 = premier motif). */
export function invalidPatterns(criteria: Pick<FilterCriteria, CriteriaPatternField>): string[] {
  const errors: string[] = [];
  for (const field of CRITERIA_PATTERN_FIELDS) {
    criteria[field].forEach((pattern, i) => {
      const reason = patternError(pattern);
      if (reason !== null)
        errors.push(`« ${criteriaListInfo[field].label} », ligne ${i + 1} : motif invalide (${reason})`);
    });
  }
  return errors;
}

/** Zone de texte « un élément par ligne » → liste, sans lignes vides ni espaces de bord. */
export const linesToList = (text: string): string[] =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
