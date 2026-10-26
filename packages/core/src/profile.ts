import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { z } from "zod";
import { REMOTE_SCOPES } from "./domain/enums";
import { profilePath } from "./paths";

/** Critères du filtre déterministe. Motifs = expressions régulières appliquées à du texte « plié » (minuscules, sans accents). */
export const FilterCriteria = z.object({
  roleTitlePatterns: z.array(z.string()).min(1),
  requiredStack: z.array(z.string()).min(1),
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

const cache = new Map<string, { mtimeMs: number; value: unknown }>();

/** Relit le fichier seulement s'il a changé : les modifications du profil s'appliquent sans redémarrage. */
function readCached<T>(path: string, parse: (content: string) => T): T {
  const { mtimeMs } = statSync(path);
  const hit = cache.get(path);
  if (hit && hit.mtimeMs === mtimeMs) return hit.value as T;
  const value = parse(readFileSync(path, "utf8"));
  cache.set(path, { mtimeMs, value });
  return value;
}

export function loadCriteria(): FilterCriteria {
  return readCached(profilePath("criteria.json"), (c) => FilterCriteria.parse(JSON.parse(c)));
}

function loadProfile(): { text: string; hash: string } {
  return readCached(profilePath("cv.md"), (c) => {
    const text = c.trim();
    return { text, hash: createHash("sha256").update(text).digest("hex") };
  });
}

/** Le Profil (profile/cv.md) : source de vérité unique des documents de candidature. */
export function loadCv(): string {
  return loadProfile().text;
}

/** Empreinte du Profil : fait partie de la clé de cache du scoring (modifier le Profil fait re-scorer). */
export function profileHash(): string {
  return loadProfile().hash;
}

export interface CandidateIdentity {
  name: string;
  email: string;
  website: string;
  github: string;
  linkedin: string;
  city: string;
}

export const CANDIDATE: CandidateIdentity = {
  name: "Robin Bonhoure",
  email: "robin.bonhoure@outlook.fr",
  website: "https://robinbonhoure.com",
  github: "https://github.com/RobinBonhoure",
  linkedin: "https://www.linkedin.com/in/robinbonhoure/",
  city: "Toulouse",
};
