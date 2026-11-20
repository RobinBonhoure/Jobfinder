/** Largeur de ligne de Biome (biome.json) : les fichiers écrits par l'app restent conformes à `pnpm lint`. */
const LINE_WIDTH = 110;
const INDENT = "  ";

/**
 * JSON indenté comme le formate Biome : objets dépliés, tableaux de valeurs simples sur une ligne
 * quand ils tiennent dans la largeur, une valeur par ligne sinon.
 */
export function formatJson(value: unknown): string {
  return `${format(value, 0, 0, 0)}\n`;
}

/** `lead` : caractères déjà écrits sur la ligne ; `tail` : caractères qui suivront (virgule). */
function format(value: unknown, depth: number, lead: number, tail: number): string {
  const pad = INDENT.repeat(depth + 1);
  const close = INDENT.repeat(depth);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const inline = `[${value.map((v) => JSON.stringify(v)).join(", ")}]`;
    const simple = value.every((v) => v === null || typeof v !== "object");
    if (simple && lead + inline.length + tail <= LINE_WIDTH) return inline;
    const items = value.map((v, i) => pad + format(v, depth + 1, pad.length, i < value.length - 1 ? 1 : 0));
    return `[\n${items.join(",\n")}\n${close}]`;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) return "{}";
    const items = entries.map(([k, v], i) => {
      const key = `${pad}${JSON.stringify(k)}: `;
      return key + format(v, depth + 1, key.length, i < entries.length - 1 ? 1 : 0);
    });
    return `{\n${items.join(",\n")}\n${close}}`;
  }
  return JSON.stringify(value);
}
