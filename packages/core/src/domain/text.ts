// Formes de comparaison du texte, pures : partagées par normalize/ (serveur) et par l'UI (testeur de critères).

export function stripAccents(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

/** Forme de comparaison : minuscules, sans accents, ponctuation → espace. */
export function fold(text: string): string {
  return stripAccents(text)
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
