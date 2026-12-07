import { createHash, randomUUID } from "node:crypto";
import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { DomainError } from "./domain/action-result";
import {
  CriteriaDocument,
  type FilterCriteria,
  type Identity,
  IdentitySchema,
  invalidEntries,
} from "./domain/profile";
import {
  applyCvEdit,
  type CvEdit,
  type CvTranslations,
  CvTranslationsSchema,
  cleanProfileData,
  composeProfileText,
  cvTexts,
  type ProfileData,
  ProfileDataSchema,
  pruneCvTranslations,
} from "./domain/profile-data";
import { formatJson } from "./json";
import { profilePath } from "./paths";

// Fichiers de profile/ : sources versionnées, relues à chaud et modifiables depuis l'app (ADR-009).

export { FilterCriteria } from "./domain/profile";
export { composeProfileText } from "./domain/profile-data";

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

const PHOTO_TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

/**
 * Photo des CV : profile/photo.{jpg,jpeg,png,webp}, hors du dépôt (.gitignore), en data URI pour que
 * la feuille A4 reste autonome à l'impression. null sans photo.
 */
export function loadCvPhoto(): string | null {
  for (const [ext, type] of Object.entries(PHOTO_TYPES)) {
    const path = profilePath(`photo.${ext}`);
    if (existsSync(path)) return `data:${type};base64,${readFileSync(path).toString("base64")}`;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Profil

/** Le Profil structuré (profile/profile.json, ADR-012), sans l'Identité. */
export function loadProfileData(): ProfileFile<ProfileData> {
  return readProfileFile("profile.json", (raw) => ProfileDataSchema.parse(JSON.parse(raw)));
}

export function saveProfileData(profile: ProfileData, expectedHash: string): string {
  const data = ProfileDataSchema.parse(cleanProfileData(profile));
  return writeProfileFile("profile.json", formatJson(data), expectedHash);
}

let composed: { key: string; text: string; hash: string } | undefined;

function composeProfile(): { text: string; hash: string } {
  const identity = loadIdentity();
  const source = loadProfileData();
  const key = `${identity.hash}:${source.hash}`;
  if (composed?.key !== key) {
    const text = composeProfileText(identity.value, source.value);
    composed = { key, text, hash: sha256(text) };
  }
  return composed;
}

/** Le Profil complet transmis aux LLM : Identité (identity.json) et profile/profile.json. */
export function loadCv(): string {
  return composeProfile().text;
}

/** Empreinte du Profil : fait partie de la clé de cache du scoring (modifier le Profil fait re-scorer). */
export function profileHash(): string {
  return composeProfile().hash;
}

// ---------------------------------------------------------------------------------------------
// Traductions figées du CV anglais

const TRANSLATIONS_FILE = "cv-translations.en.json";

/** Traductions figées (texte français → anglais) ; fichier absent = aucune traduction. */
export function loadCvTranslations(): ProfileFile<CvTranslations> {
  if (!existsSync(profilePath(TRANSLATIONS_FILE)))
    writeFileSync(profilePath(TRANSLATIONS_FILE), "{}\n", "utf8");
  return readProfileFile(TRANSLATIONS_FILE, (raw) => CvTranslationsSchema.parse(JSON.parse(raw)));
}

/** Écrit les traductions des textes actuels du CV, dans leur ordre ; les traductions périmées disparaissent. */
export function saveCvTranslations(translations: CvTranslations, expectedHash: string): string {
  const kept = pruneCvTranslations(translations, cvTexts(loadProfileData().value, getIdentity()));
  return writeProfileFile(TRANSLATIONS_FILE, formatJson(kept), expectedHash);
}

/**
 * Enregistre un texte retouché sur la feuille du CV dans sa source (Profil, Identité ou traductions figées,
 * voir applyCvEdit). Renvoie le message à afficher et le texte enregistré.
 */
export function saveCvEdit(edit: CvEdit): { message: string; text: string } {
  const profile = loadProfileData();
  const identity = loadIdentity();
  const translations = loadCvTranslations();
  const { text, change } = applyCvEdit(edit, profile.value, identity.value, translations.value);
  const translationNote = " : sa traduction anglaise est à refaire (Admin › CV)";
  if (!change) return { text, message: "Texte inchangé" };
  switch (change.file) {
    case "profile":
      saveProfileData(change.profile, profile.hash);
      return { text, message: `Enregistré dans le Profil${change.lostTranslation ? translationNote : ""}` };
    case "identity":
      saveIdentity(change.identity, identity.hash);
      return { text, message: `Enregistré dans l'Identité${change.lostTranslation ? translationNote : ""}` };
    case "translations":
      saveCvTranslations(change.translations, translations.hash);
      return { text, message: "Traduction anglaise enregistrée" };
  }
}

// ---------------------------------------------------------------------------------------------
// Critères de filtrage

export function loadCriteriaDocument(): ProfileFile<CriteriaDocument> {
  return readProfileFile("criteria.json", (raw) => CriteriaDocument.parse(JSON.parse(raw)));
}

export function loadCriteria(): FilterCriteria {
  return loadCriteriaDocument().value;
}

/** Valide (schéma, puis chaque élément compilé) et écrit profile/criteria.json, dans l'ordre des clés du fichier. */
export function saveCriteria(input: CriteriaDocument, expectedHash: string): string {
  const { $comment, ...criteria } = CriteriaDocument.parse(input);
  const doc = {
    $comment: $comment.trim(),
    roleTitlePatterns: criteria.roleTitlePatterns,
    requiredStack: criteria.requiredStack,
    preferredStack: criteria.preferredStack,
    titleExclusions: criteria.titleExclusions,
    descriptionExclusions: criteria.descriptionExclusions,
    seniorityTitleExclusions: criteria.seniorityTitleExclusions,
    localLocations: criteria.localLocations,
    companyExclusions: criteria.companyExclusions.map((s) => s.trim()).filter(Boolean),
    rejectRemoteScopes: criteria.rejectRemoteScopes,
  };
  const errors = invalidEntries(doc);
  if (errors.length > 0) throw new DomainError("VALIDATION", errors.join(" ; "));
  return writeProfileFile("criteria.json", formatJson(doc), expectedHash);
}

/** Signature des lettres et des messages. */
export function candidateSignature(): string {
  const i = getIdentity();
  return `${i.name} — ${i.website} — ${i.email}`;
}
