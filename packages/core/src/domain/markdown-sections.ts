// Découpage d'un document Markdown en sections de niveau 2 (`## `), pour l'éditer section par section.

export interface MarkdownSection {
  /** Texte du titre, sans `## `. */
  title: string;
  /** Contenu sous le titre, sans lignes vides de bord. */
  body: string;
}

export interface MarkdownSections {
  /** Ce qui précède la première section. */
  preamble: string;
  sections: MarkdownSection[];
}

/** Sans lignes vides de bord, en gardant l'indentation de la première ligne. */
const trimBlock = (text: string) => text.replace(/^\s*\n/, "").trimEnd();

/** Sépare le préambule et les sections `## ` (les titres dans un bloc de code ``` sont ignorés). */
export function splitMarkdownSections(text: string): MarkdownSections {
  const preamble: string[] = [];
  const sections: Array<{ title: string; lines: string[] }> = [];
  let inFence = false;
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const heading = inFence ? null : /^## (.*)$/.exec(line);
    if (heading) sections.push({ title: (heading[1] ?? "").trim(), lines: [] });
    else (sections.at(-1)?.lines ?? preamble).push(line);
  }
  return {
    preamble: trimBlock(preamble.join("\n")),
    sections: sections.map((s) => ({ title: s.title, body: trimBlock(s.lines.join("\n")) })),
  };
}

/** Inverse de `splitMarkdownSections` : blocs séparés par une ligne vide, fin de fichier par un saut de ligne. */
export function joinMarkdownSections({ preamble, sections }: MarkdownSections): string {
  const blocks = [
    trimBlock(preamble),
    ...sections.map((s) => [`## ${s.title.trim()}`, trimBlock(s.body)].filter(Boolean).join("\n\n")),
  ];
  return `${blocks.filter(Boolean).join("\n\n")}\n`;
}
