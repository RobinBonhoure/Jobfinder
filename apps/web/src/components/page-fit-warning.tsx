"use client";

import { useEffect, useState } from "react";
import { Badge } from "./ui";

const MM_TO_PX = 96 / 25.4;
/**
 * Hauteur de feuille qui tient sur deux pages A4 à l'impression : la page 1 garde une marge basse de 12 mm,
 * la page 2 des marges haute et basse de 12 mm (voir @page dans globals.css).
 */
const TWO_PAGES_PX = (297 * 2 - 36) * MM_TO_PX;

/**
 * Signale une feuille de CV qui déborde de deux pages A4 : la longueur du texte produit par le LLM varie,
 * et les retouches à la main la font bouger. Suit la hauteur de `.cv-sheet` en continu.
 */
export function PageFitWarning() {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const sheet = document.querySelector<HTMLElement>(".cv-sheet");
    if (!sheet) return;
    const check = () => setOver(sheet.scrollHeight > TWO_PAGES_PX + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);
  if (!over) return null;
  return (
    <Badge tone="bad" title="Raccourcis le texte directement sur la feuille, ou régénère le CV">
      Dépasse deux pages A4
    </Badge>
  );
}
