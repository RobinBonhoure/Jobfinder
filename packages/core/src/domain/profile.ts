import { z } from "zod";
import { CriteriaElement, CriteriaEntry, entryError } from "./criteria";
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

/**
 * Critères de filtrage (ADR-010). Chaque élément est une chaîne de Mots-clés équivalents ou un Motif avancé
 * (`/regex/`) ; les listes d'exclusion acceptent aussi une exclusion avec Exception.
 */
export const FilterCriteria = z.object({
  roleTitlePatterns: z.array(CriteriaElement).min(1, "Au moins un titre de poste"),
  requiredStack: z.array(CriteriaElement).min(1, "Au moins une techno requise"),
  preferredStack: z.array(CriteriaElement).default([]),
  titleExclusions: z.array(CriteriaEntry).default([]),
  descriptionExclusions: z.array(CriteriaEntry).default([]),
  seniorityTitleExclusions: z.array(CriteriaEntry).default([]),
  companyExclusions: z.array(z.string()).default([]),
  /** Localisations « chez Robin » : bonus, et hybride/présentiel signalé au lieu d'être rejeté. */
  localLocations: z.array(CriteriaElement).default([]),
  rejectRemoteScopes: z.array(z.enum(REMOTE_SCOPES)).default(["other"]),
});
export type FilterCriteria = z.infer<typeof FilterCriteria>;

/** Le fichier profile/criteria.json : les critères, plus des notes libres (`$comment`). */
export const CriteriaDocument = FilterCriteria.extend({ $comment: z.string().max(5000).default("") });
export type CriteriaDocument = z.infer<typeof CriteriaDocument>;

/** Listes d'éléments comparés au texte de l'offre. `companyExclusions` n'en fait pas partie : ce sont des noms. */
export const CRITERIA_MATCH_FIELDS = [
  "roleTitlePatterns",
  "requiredStack",
  "preferredStack",
  "titleExclusions",
  "descriptionExclusions",
  "seniorityTitleExclusions",
  "localLocations",
] as const satisfies ReadonlyArray<keyof FilterCriteria>;
export type CriteriaMatchField = (typeof CRITERIA_MATCH_FIELDS)[number];

export type CriteriaListField = CriteriaMatchField | "companyExclusions";

/** Ce que le filtre fait d'une correspondance (evaluate.ts) : garder, écarter, ou moduler le pré-score. */
export type CriteriaEffect = "require" | "exclude" | "bonus" | "malus" | "local";

/** Texte d'offre auquel le filtre applique la liste (evaluate.ts), `null` pour les noms d'entreprise. */
export type CriteriaTarget = "title" | "body" | "titleAndBody" | "location";

/** Ordre d'affichage, explication et application de chaque liste, telle que le filtre l'applique. */
export const criteriaListInfo: Record<
  CriteriaListField,
  {
    label: string;
    help: string;
    effect: CriteriaEffect;
    target: CriteriaTarget | null;
    /** La liste accepte des exclusions avec Exception. */
    exceptions: boolean;
  }
> = {
  roleTitlePatterns: {
    label: "Titres de poste",
    help: "L'offre est écartée si son titre ne contient aucun de ces mots.",
    effect: "require",
    target: "title",
    exceptions: false,
  },
  requiredStack: {
    label: "Stack requise",
    help: "L'offre est écartée si aucune de ces technos n'apparaît dans le titre ou la description. Chaque techno trouvée relève le pré-score.",
    effect: "require",
    target: "titleAndBody",
    exceptions: false,
  },
  titleExclusions: {
    label: "Exclusions sur le titre",
    help: "L'offre est écartée si son titre contient l'un de ces mots, sauf Exception.",
    effect: "exclude",
    target: "title",
    exceptions: true,
  },
  seniorityTitleExclusions: {
    label: "Séniorité exclue",
    help: "L'offre est écartée si son titre contient l'un de ces mots (junior, stage…).",
    effect: "exclude",
    target: "title",
    exceptions: true,
  },
  companyExclusions: {
    label: "Entreprises exclues",
    help: "Noms d'entreprise, comparés sans casse ni forme juridique.",
    effect: "exclude",
    target: null,
    exceptions: false,
  },
  preferredStack: {
    label: "Stack appréciée",
    help: "Ne rejette rien : chaque techno trouvée (2 au plus) relève le pré-score.",
    effect: "bonus",
    target: "titleAndBody",
    exceptions: false,
  },
  descriptionExclusions: {
    label: "Signaux négatifs dans la description",
    help: "Ne rejette rien : chaque signal trouvé (4 au plus) abaisse le pré-score.",
    effect: "malus",
    target: "body",
    exceptions: true,
  },
  localLocations: {
    label: "Localisations proches",
    help: "Une offre hybride ou sur site localisée ici est gardée et signalée au lieu d'être écartée ; en full remote, petit bonus.",
    effect: "local",
    target: "location",
    exceptions: false,
  },
};

export const CRITERIA_LIST_FIELDS = Object.keys(criteriaListInfo) as CriteriaListField[];

/** Groupes d'affichage des critères, par effet. */
export const CRITERIA_GROUPS: ReadonlyArray<{ title: string; help: string; effects: CriteriaEffect[] }> = [
  {
    title: "Pour être gardée",
    help: "Chaque liste doit trouver au moins un de ses mots dans l'offre.",
    effects: ["require"],
  },
  { title: "Écartée si", help: "Un seul élément trouvé suffit à écarter l'offre.", effects: ["exclude"] },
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
  return { title, body, titleAndBody: `${title}\n${body}`, location: fold(sample.location) };
}

export const remoteScopeLabel: Record<RemoteScope, string> = {
  france: "France",
  europe: "Europe",
  worldwide: "Monde entier",
  other: "Autre pays (hors France)",
  unknown: "Non précisé",
};

/** Éléments invalides, avec le libellé de la liste et le numéro de ligne (1 = premier élément). */
export function invalidEntries(criteria: Pick<FilterCriteria, CriteriaMatchField>): string[] {
  const errors: string[] = [];
  for (const field of CRITERIA_MATCH_FIELDS) {
    criteria[field].forEach((entry, i) => {
      const reason = entryError(entry);
      if (reason !== null) errors.push(`« ${criteriaListInfo[field].label} », ligne ${i + 1} : ${reason}`);
    });
  }
  return errors;
}

function identitySection(i: Identity): string {
  return [
    "## Identité",
    "",
    `- ${i.name}, ${i.city}`,
    `- ${[i.email, i.website, i.github, i.linkedin].join(" · ")}`,
    `- Langues : ${i.languages.join(", ")}`,
  ].join("\n");
}

/**
 * Texte du Profil lu par les LLM : titre, préambule éventuel de cv.md, Identité, puis les sections de cv.md.
 * L'Identité s'insère avant la première section (`## `).
 */
export function composeProfileText(identity: Identity, source: string): string {
  const body = source.trim();
  const at = Math.max(body.search(/^## /m), 0);
  return [
    `# Profil — ${identity.name}`,
    body.slice(0, at).trim(),
    identitySection(identity),
    body.slice(at).trim(),
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Zone de texte « un élément par ligne » → liste, sans lignes vides ni espaces de bord. */
export const linesToList = (text: string): string[] =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
