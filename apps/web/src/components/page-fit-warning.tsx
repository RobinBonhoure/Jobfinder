"use client";

import { useEffect, useState } from "react";
import { Badge } from "./ui";

/** Hauteur d'une page A4 en pixels CSS (96 px par pouce). */
const A4_HEIGHT_PX = (297 * 96) / 25.4;

/**
 * Signale une feuille de CV qui déborde d'une page A4 : la longueur du texte produit par le LLM varie,
 * et les retouches à la main la font bouger. Suit la hauteur de `.cv-sheet` en continu.
 */
export function PageFitWarning() {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const sheet = document.querySelector<HTMLElement>(".cv-sheet");
    if (!sheet) return;
    const check = () => setOver(sheet.scrollHeight > A4_HEIGHT_PX + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);
  if (!over) return null;
  return (
    <Badge tone="bad" title="Raccourcis le texte directement sur la feuille, ou régénère le CV">
      Dépasse une page A4
    </Badge>
  );
}
