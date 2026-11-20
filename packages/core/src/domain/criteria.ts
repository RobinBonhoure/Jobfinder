import { z } from "zod";
import { fold } from "./text";

// Éléments des Critères de filtrage (ADR-010) : Mots-clés équivalents, Motif avancé, exclusion avec Exception.
// Tout se compare au texte plié (`fold`) : minuscules, sans accents, ponctuation → espace sauf `+ # .`.

/** Un élément : `"react, react.js"` (Mots-clés) ou `"/^31\\b/"` (Motif avancé). */
export const CriteriaElement = z.string().trim().min(1, "Élément vide");

/** Élément d'une liste d'exclusion : un élément, ou un élément avec Exception. */
export const CriteriaEntry = z.union([
  CriteriaElement,
  z.object({ match: CriteriaElement, unless: CriteriaElement }),
]);
export type CriteriaEntry = z.infer<typeof CriteriaEntry>;

export type ParsedElement = { kind: "keywords"; keywords: string[] } | { kind: "regex"; source: string };

export function parseElement(text: string): ParsedElement {
  const t = text.trim();
  const regex = /^\/(.+)\/$/s.exec(t);
  if (regex?.[1]) return { kind: "regex", source: regex[1] };
  return {
    kind: "keywords",
    keywords: t
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean),
  };
}

const escapeChar = (c: string) => c.replace(/[.*+?^${}()|[\]\\#]/g, "\\$&");
const isAlnum = (c: string | undefined) => c !== undefined && /[a-z0-9]/.test(c);

/**
 * Source regex d'un Mot-clé, à appliquer au texte plié : mot entier ; point ou espace internes optionnels
 * (`next.js` → nextjs, next js) ; `*` final = préfixe (`développeu*`). `null` si rien ne reste après pliage.
 */
export function keywordSource(keyword: string): string | null {
  const prefix = keyword.trim().endsWith("*");
  const body = fold(prefix ? keyword.trim().slice(0, -1) : keyword);
  if (!/[a-z0-9]/.test(body)) return null;
  let src = "";
  for (let i = 0; i < body.length; i++) {
    const c = body[i] ?? "";
    const internal = i > 0 && i < body.length - 1;
    if (c === "." && internal) src += "(?:\\.| )?";
    else if (c === " ") src += " ?";
    else src += escapeChar(c);
  }
  const start = isAlnum(body[0]) ? "(?<![a-z0-9])" : "";
  const end = !prefix && isAlnum(body.at(-1)) ? "(?![a-z0-9])" : "";
  return `${start}${src}${end}`;
}

/** Raison pour laquelle l'élément est inutilisable, ou `null`. */
export function elementError(text: string): string | null {
  const parsed = parseElement(text);
  if (parsed.kind === "regex") {
    try {
      new RegExp(parsed.source, "i");
      return null;
    } catch (err) {
      const reason = err instanceof Error ? err.message : "";
      return `Motif avancé invalide : ${reason.replace(/^Invalid regular expression: (?:\/.*\/[a-z]*: )?/, "")}`;
    }
  }
  if (parsed.keywords.length === 0) return "Aucun mot-clé";
  const empty = parsed.keywords.find((k) => keywordSource(k) === null);
  return empty ? `« ${empty} » ne contient ni lettre ni chiffre` : null;
}

export function entryError(entry: CriteriaEntry): string | null {
  if (typeof entry === "string") return elementError(entry);
  const match = elementError(entry.match);
  if (match) return match;
  const unless = elementError(entry.unless);
  return unless ? `Exception : ${unless}` : null;
}

/** Regex d'un élément valide (à appliquer au texte plié). */
export function compileElement(text: string): RegExp {
  const parsed = parseElement(text);
  if (parsed.kind === "regex") return new RegExp(parsed.source, "i");
  const sources = parsed.keywords.map(keywordSource).filter((s): s is string => s !== null);
  return new RegExp(sources.map((s) => `(?:${s})`).join("|"), "i");
}

/** Test d'un élément sur le texte plié ; lève une erreur si l'élément est invalide. */
export function compileEntry(entry: CriteriaEntry): (folded: string) => boolean {
  if (typeof entry === "string") {
    const re = compileElement(entry);
    return (t) => re.test(t);
  }
  const match = compileElement(entry.match);
  const unless = compileElement(entry.unless);
  return (t) => match.test(t) && !unless.test(t);
}

/** Correspondance tolérante (testeur de l'UI) : un élément invalide ne correspond à rien. */
export function entryMatches(entry: CriteriaEntry, folded: string): boolean {
  if (entryError(entry) !== null) return false;
  return compileEntry(entry)(folded);
}

/** Libellé d'un élément dans les codes de rejet et les listes : son texte, Exception comprise. */
export const entryLabel = (entry: CriteriaEntry) =>
  typeof entry === "string" ? entry : `${entry.match} sauf ${entry.unless}`;
