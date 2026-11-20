import { fold } from "./text";

// Structure de certaines sections du Profil (profile/cv.md), pour les éditer en fiches, en tableau ou en lignes.
// Règle : une section n'est structurée que si sa relecture puis sa réécriture redonnent exactement le même texte.
// Sinon elle reste du texte libre, et rien n'est perdu.

/** Niveaux de preuve d'une compétence (GLOSSARY.md). */
export const PROOF_LEVELS = ["production", "perso", "formation", "notions"] as const;
export type ProofLevel = (typeof PROOF_LEVELS)[number];

export const proofLevelLabel: Record<ProofLevel, string> = {
  production: "Production",
  perso: "Perso",
  formation: "Formation",
  notions: "Notions",
};

export type EntryHeading =
  | { kind: "experience"; organization: string; role: string; period: string }
  | { kind: "project"; name: string; year: string; link: string; note: string }
  | { kind: "raw"; text: string };

/** Une expérience ou un projet : titre `### `, note en italique, contenu Markdown, ligne « Stack : ». */
export interface ProfileEntry {
  heading: EntryHeading;
  note: string;
  content: string;
  stack: string[];
}

export interface SkillRow {
  domain: string;
  skill: string;
  levels: ProofLevel[];
  precision: string;
}

export interface TimelineItem {
  period: string;
  text: string;
}

export type SectionBody =
  | { kind: "entries"; entryKind: "experience" | "project"; intro: string; entries: ProfileEntry[] }
  | { kind: "skills"; rows: SkillRow[] }
  | { kind: "timeline"; items: TimelineItem[] }
  | { kind: "text"; text: string };

// ---------------------------------------------------------------------------------------------
// Titres d'entrée

const YEAR = /^\d{4}(?: – \d{4})?$/;

function parseHeading(raw: string, entryKind: "experience" | "project"): EntryHeading {
  if (entryKind === "experience") {
    const dash = raw.indexOf(" — ");
    const dot = raw.lastIndexOf(" · ");
    if (dash > 0 && dot > dash) {
      return {
        kind: "experience",
        organization: raw.slice(0, dash),
        role: raw.slice(dash + 3, dot),
        period: raw.slice(dot + 3),
      };
    }
    return { kind: "raw", text: raw };
  }
  const [name = "", ...rest] = raw.split(" · ");
  let year = "";
  let link = "";
  let note = "";
  for (const part of rest) {
    if (!year && !link && YEAR.test(part)) year = part;
    else if (!link && /^https?:\/\//.test(part)) {
      const space = part.indexOf(" ");
      link = space < 0 ? part : part.slice(0, space);
      note = space < 0 ? "" : part.slice(space + 1);
    } else return { kind: "raw", text: raw };
  }
  return { kind: "project", name, year, link, note };
}

export function headingText(h: EntryHeading): string {
  if (h.kind === "raw") return h.text;
  if (h.kind === "experience") return `${h.organization} — ${h.role} · ${h.period}`;
  const link = [h.link, h.note].filter(Boolean).join(" ");
  return [h.name, h.year, link].filter(Boolean).join(" · ");
}

// ---------------------------------------------------------------------------------------------
// Entrées (Expérience, Projets personnels)

/** Sépare sur les virgules hors parenthèses : « API REST (front, auth), Vitest » → 2 éléments. */
function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const c of text) {
    if (c === "(") depth++;
    if (c === ")") depth = Math.max(0, depth - 1);
    if (c === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else current += c;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

const STACK_PREFIX = "Stack : ";

function parseEntry(block: string, entryKind: "experience" | "project"): ProfileEntry {
  const [first = "", ...lines] = block.split("\n");
  const heading = parseHeading(first.replace(/^### /, ""), entryKind);
  let note = "";
  const noteLine = lines[0] !== undefined ? /^\*([^*].*[^*]|[^*])\*$/.exec(lines[0]) : null;
  if (noteLine?.[1]) {
    note = noteLine[1];
    lines.shift();
  }
  let body = lines.join("\n").trim();
  let stack: string[] = [];
  const paragraphs = body.split("\n\n");
  const last = paragraphs.at(-1) ?? "";
  if (last.startsWith(STACK_PREFIX) && !last.includes("\n")) {
    stack = splitTopLevel(last.slice(STACK_PREFIX.length));
    body = paragraphs.slice(0, -1).join("\n\n").trim();
  }
  return { heading, note, content: body, stack };
}

function serializeEntry(e: ProfileEntry): string {
  const head = [`### ${headingText(e.heading)}`, e.note.trim() && `*${e.note.trim()}*`, e.content.trim()]
    .filter(Boolean)
    .join("\n");
  const stack = e.stack.map((s) => s.trim()).filter(Boolean);
  return stack.length > 0 ? `${head}\n\n${STACK_PREFIX}${stack.join(", ")}` : head;
}

// ---------------------------------------------------------------------------------------------
// Compétences (tableau)

const SKILLS_HEADER = "| Domaine | Compétence | Niveau de preuve |\n|---|---|---|";

function parseSkills(body: string): SkillRow[] | null {
  if (!body.startsWith(SKILLS_HEADER)) return null;
  const rows: SkillRow[] = [];
  for (const line of body.slice(SKILLS_HEADER.length).trim().split("\n")) {
    const cells = /^\| (.+?) \| (.+?) \| (.+?) \|$/.exec(line);
    if (!cells) return null;
    const level = /^([a-z, ]+?)(?: \((.+)\))?$/.exec(cells[3] ?? "");
    const levels = (level?.[1] ?? "").split(", ");
    if (!level || !levels.every((l): l is ProofLevel => (PROOF_LEVELS as readonly string[]).includes(l)))
      return null;
    rows.push({ domain: cells[1] ?? "", skill: cells[2] ?? "", levels, precision: level[2] ?? "" });
  }
  return rows;
}

/** Cellule « Niveau de preuve » : niveaux dans l'ordre canonique, précision entre parenthèses. */
export const levelCell = (levels: ProofLevel[], precision: string) =>
  `${PROOF_LEVELS.filter((l) => levels.includes(l)).join(", ")}${precision.trim() ? ` (${precision.trim()})` : ""}`;

function serializeSkills(rows: SkillRow[]): string {
  const lines = rows
    .filter((r) => r.skill.trim())
    .map((r) => `| ${r.domain.trim()} | ${r.skill.trim()} | ${levelCell(r.levels, r.precision)} |`);
  return [SKILLS_HEADER, ...lines].join("\n");
}

// ---------------------------------------------------------------------------------------------
// Formation (liste datée)

function parseTimeline(body: string): TimelineItem[] | null {
  const items: TimelineItem[] = [];
  for (const line of body.split("\n")) {
    if (!line.startsWith("- ")) return null;
    const dated = /^- \*\*(.+?)\*\* : (.+)$/.exec(line);
    items.push(
      dated ? { period: dated[1] ?? "", text: dated[2] ?? "" } : { period: "", text: line.slice(2) },
    );
  }
  return items;
}

function serializeTimeline(items: TimelineItem[]): string {
  return items
    .filter((i) => i.text.trim())
    .map((i) => (i.period.trim() ? `- **${i.period.trim()}** : ${i.text.trim()}` : `- ${i.text.trim()}`))
    .join("\n");
}

// ---------------------------------------------------------------------------------------------
// Section

/** Forme attendue d'une section, d'après son titre. */
function shapeOf(title: string): "experience" | "project" | "skills" | "timeline" | "text" {
  const t = fold(title);
  if (t === "experience" || t === "experiences") return "experience";
  if (t.startsWith("projets")) return "project";
  if (t === "competences") return "skills";
  if (t === "formation") return "timeline";
  return "text";
}

export function serializeSectionBody(b: SectionBody): string {
  if (b.kind === "text") return b.text;
  if (b.kind === "skills") return serializeSkills(b.rows);
  if (b.kind === "timeline") return serializeTimeline(b.items);
  return [b.intro.trim(), ...b.entries.map(serializeEntry)].filter(Boolean).join("\n\n");
}

function tryParse(title: string, body: string): SectionBody | null {
  const shape = shapeOf(title);
  if (shape === "skills") {
    const rows = parseSkills(body);
    return rows && { kind: "skills", rows };
  }
  if (shape === "timeline") {
    const items = parseTimeline(body);
    return items && { kind: "timeline", items };
  }
  if (shape === "experience" || shape === "project") {
    const at = body.search(/^### /m);
    const intro = at < 0 ? body : body.slice(0, at);
    const blocks = at < 0 ? [] : body.slice(at).split(/\n+(?=### )/);
    return {
      kind: "entries",
      entryKind: shape,
      intro: intro.trim(),
      entries: blocks.map((b) => parseEntry(b, shape)),
    };
  }
  return null;
}

/** Corps d'une section, structuré si sa forme est reconnue et relue sans perte ; sinon texte libre. */
export function parseSectionBody(title: string, body: string): SectionBody {
  const parsed = tryParse(title, body);
  if (parsed && serializeSectionBody(parsed) === body) return parsed;
  return { kind: "text", text: body };
}

/** Entrée vide d'une section de fiches. */
export const emptyEntry = (entryKind: "experience" | "project"): ProfileEntry => ({
  heading:
    entryKind === "experience"
      ? { kind: "experience", organization: "", role: "", period: "" }
      : { kind: "project", name: "", year: "", link: "", note: "" },
  note: "",
  content: "",
  stack: [],
});
