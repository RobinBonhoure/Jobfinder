"use client";

import type { ActionResult } from "@jobhunt/core/domain";
import { type RefObject, useEffect, useRef, useState, useTransition } from "react";

/** Enregistrement par server action depuis un formulaire contrôlé : état d'attente et message de retour. */
export function useSave() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const save = (action: () => Promise<ActionResult<{ message: string }>>) =>
    start(async () => {
      setMessage(null);
      const res = await action();
      setMessage(res.ok ? { ok: true, text: res.data.message } : { ok: false, text: res.message });
    });
  return { pending, message, save };
}

const LEAVE_PROMPT = "Des modifications ne sont pas enregistrées. Quitter la page quand même ?";

/** Clics déjà confirmés : une seule question quand plusieurs formulaires de la page sont modifiés. */
const prompted = new WeakSet<Event>();

/**
 * Formulaire modifié : demande confirmation avant de quitter la page (fermeture, rechargement, lien interne),
 * et Ctrl+S (⌘S) enregistre quand le focus est dans `scope`.
 */
export function useUnsavedChanges(scope: RefObject<HTMLElement | null>, dirty: boolean, onSave: () => void) {
  const latest = useRef(onSave);
  useEffect(() => {
    latest.current = onSave;
  });

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    // Les liens Next naviguent sans déclencher beforeunload : on intercepte le clic en phase de capture.
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!link || link.getAttribute("target") === "_blank" || e.ctrlKey || e.metaKey) return;
      if (prompted.has(e)) return;
      prompted.add(e);
      if (!window.confirm(LEAVE_PROMPT)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
      if (!scope.current?.contains(document.activeElement)) return;
      e.preventDefault();
      latest.current();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [dirty, scope]);
}
