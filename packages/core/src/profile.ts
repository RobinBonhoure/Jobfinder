import { createHash, randomUUID } from "node:crypto";
import { readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { DomainError } from "./domain/action-result";
import {
  CriteriaDocument,
  type FilterCriteria,
  type Identity,
  IdentitySchema,
  invalidPatterns,
} from "./domain/profile";
import { formatJson } from "./json";
import { profilePath } from "./paths";

// Fichiers de profile/ : sources versionnées, relues à chaud et modifiables depuis l'app (ADR-009).

export { FilterCriteria } from "./domain/profile";

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

/** Contenu d'un fichier de profile/ et empreinte de son texte brut (protection contre l'écrasement). */
export interface ProfileFile<T> {
  value: T;
  hash: string;
}

const cache = new Map<string, { mtimeMs: number; file: ProfileFile<unknown> }>();

/** Relit le fichier seulement s'il a changé : les modifications s'appliquent sans redémarrage. */
function readProfileFile<T>(name: string, parse: (raw: string) => T): ProfileFile<T> {
  const path = profilePath(name);
  const { mtimeMs } = statSync(path);
  const hit = cache.get(path);
  if (hit && hit.mtimeMs === mtimeMs) return hit.file as ProfileFile<T>;
  const raw = readFileSync(path, "utf8");
  const file = { value: parse(raw), hash: sha256(raw) };
  cache.set(path, { mtimeMs, file });
  return file;
}

/**
 * Écrit un fichier de profile/ si personne ne l'a modifié depuis sa lecture par le formulaire
 * (`expectedHash`), sinon CONFLICT. Écriture atomique : fichier temporaire puis renommage.
 * Renvoie l'empreinte du nouveau contenu.
 */
function writeProfileFile(name: string, content: string, expectedHash: string): string {
  const path = profilePath(name);
  if (sha256(readFileSync(path, "utf8")) !== expectedHash) {
    throw new DomainError(
      "CONFLICT",
      `profile/${name} a été modifié ailleurs (VS Code ?) : recharge la page avant d'enregistrer.`,
    );
  }
  const tmp = `${path}.${randomUUID()}.tmp`;
  writeFileSync(tmp, content, "utf8");
  renameSync(tmp, path);
  cache.delete(path);
  return sha256(content);
}

const normalizeText = (text: string) => `${text.replace(/\r\n?/g, "\n").trim()}\n`;

// ---------------------------------------------------------------------------------------------
// Identité

export function loadIdentity(): ProfileFile<Identity> {
  return readProfileFile("identity.json", (raw) => IdentitySchema.parse(JSON.parse(raw)));
}

/** L'Identité courante : en-têtes de CV, signatures. */
export function getIdentity(): Identity {
  return loadIdentity().value;
}

export function saveIdentity(identity: Identity, expectedHash: string): string {
  return writeProfileFile("identity.json", formatJson(IdentitySchema.parse(identity)), expectedHash);
}

// ---------------------------------------------------------------------------------------------
// Profil

/** Texte de profile/cv.md tel qu'il est édité (sans l'Identité). */
export function loadProfileSource(): ProfileFile<string> {
  return readProfileFile("cv.md", (raw) => raw);
}

export function saveProfileSource(text: string, expectedHash: string): string {
  if (text.trim().length < 200)
    throw new DomainError("VALIDATION", "Profil vide ou presque : rien n'est enregistré");
  return writeProfileFile("cv.md", normalizeText(text), expectedHash);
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

let composed: { key: string; text: string; hash: string } | undefined;

function composeProfile(): { text: string; hash: string } {
  const identity = loadIdentity();
  const source = loadProfileSource();
  const key = `${identity.hash}:${source.hash}`;
  if (composed?.key !== key) {
    const text = composeProfileText(identity.value, source.value);
    composed = { key, text, hash: sha256(text) };
  }
  return composed;
}

/** Le Profil complet transmis aux LLM : Identité (identity.json) et profile/cv.md. */
export function loadCv(): string {
  return composeProfile().text;
}

/** Empreinte du Profil : fait partie de la clé de cache du scoring (modifier le Profil fait re-scorer). */
export function profileHash(): string {
  return composeProfile().hash;
}

// ---------------------------------------------------------------------------------------------
// Critères de filtrage

export function loadCriteriaDocument(): ProfileFile<CriteriaDocument> {
  return readProfileFile("criteria.json", (raw) => CriteriaDocument.parse(JSON.parse(raw)));
}

export function loadCriteria(): FilterCriteria {
  return loadCriteriaDocument().value;
}

/** Valide (schéma et regex) puis écrit profile/criteria.json. Les lignes vides sont ignorées. */
export function saveCriteria(input: CriteriaDocument, expectedHash: string): string {
  const clean = (list: string[]) => list.map((s) => s.trim()).filter(Boolean);
  const { $comment, ...criteria } = CriteriaDocument.parse(input);
  const doc = {
    $comment: $comment.trim(),
    roleTitlePatterns: clean(criteria.roleTitlePatterns),
    requiredStack: clean(criteria.requiredStack),
    preferredStack: clean(criteria.preferredStack),
    titleExclusions: clean(criteria.titleExclusions),
    descriptionExclusions: clean(criteria.descriptionExclusions),
    seniorityTitleExclusions: clean(criteria.seniorityTitleExclusions),
    localLocations: clean(criteria.localLocations),
    companyExclusions: clean(criteria.companyExclusions),
    rejectRemoteScopes: criteria.rejectRemoteScopes,
  };
  const checked = CriteriaDocument.parse(doc);
  const errors = invalidPatterns(checked);
  if (errors.length > 0) throw new DomainError("VALIDATION", errors.join(" ; "));
  return writeProfileFile("criteria.json", formatJson(doc), expectedHash);
}

/** Signature des lettres et des messages. */
export function candidateSignature(): string {
  const i = getIdentity();
  return `${i.name} — ${i.website} — ${i.email}`;
}
