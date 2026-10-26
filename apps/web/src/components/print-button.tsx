"use client";

import { buttonClass } from "./ui";

export function PrintButton({ label = "Imprimer / PDF" }: { label?: string }) {
  return (
    <button type="button" className={buttonClass.primary} onClick={() => window.print()}>
      {label}
    </button>
  );
}
