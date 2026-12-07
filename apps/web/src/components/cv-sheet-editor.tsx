"use client";

import type { CvLanguage } from "@jobhunt/core/domain";
import { type FocusEvent, type KeyboardEvent, type ReactNode, useEffect, useState } from "react";
import { saveCvEditAction } from "@/actions/profile";

const fieldOf = (target: EventTarget): HTMLElement | null =>
  target instanceof HTMLElement && target.dataset.cvField ? target : null;

/**
 * Enregistre les retouches de la feuille du CV (CvSheet) : à la sortie d'un champ `data-cv-field` modifié,
 * le texte part dans sa source (Profil, Identité ou traduction anglaise). Entrée valide, Échap annule.
 * En cas de refus, le champ reprend son texte et le message dit pourquoi.
 */
export function CvSheetEditor({ language, children }: { language: CvLanguage; children: ReactNode }) {
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(0);

  useEffect(() => {
    if (!status?.ok) return;
    const timer = setTimeout(() => setStatus(null), 5000);
    return () => clearTimeout(timer);
  }, [status]);

  const onBlur = async (event: FocusEvent<HTMLDivElement>) => {
    const el = fieldOf(event.target);
    const field = el?.dataset.cvField;
    if (!el || !field) return;
    const previous = el.dataset.cvText ?? "";
    const text = el.textContent ?? "";
    if (text === previous) return;
    el.dataset.cvSaving = "";
    setSaving((n) => n + 1);
    const res = await saveCvEditAction({ language, field, previous, text });
    delete el.dataset.cvSaving;
    setSaving((n) => n - 1);
    if (res.ok) {
      el.dataset.cvText = res.data.text;
      el.textContent = res.data.text;
      setStatus({ ok: true, text: res.data.message });
    } else {
      el.textContent = previous;
      setStatus({ ok: false, text: res.message });
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const el = fieldOf(event.target);
    if (!el) return;
    if (event.key === "Enter") {
      event.preventDefault();
      el.blur();
    } else if (event.key === "Escape") {
      el.textContent = el.dataset.cvText ?? "";
      el.blur();
    }
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: délégation des événements des champs modifiables de la feuille
    <div onBlur={onBlur} onKeyDown={onKeyDown}>
      {children}
      {(saving > 0 || status) && (
        <p
          role="status"
          className={`fixed right-6 bottom-6 z-50 max-w-sm rounded-md border bg-surface px-3 py-2 text-xs shadow-lg print:hidden ${
            saving > 0
              ? "border-line text-ink-2"
              : status?.ok
                ? "border-good text-good"
                : "border-bad text-bad"
          }`}
        >
          {saving > 0 ? "Enregistrement…" : status?.text}
        </p>
      )}
    </div>
  );
}
