"use client";

import type { ActionResult } from "@jobhunt/core/domain";
import { useState, useTransition } from "react";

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
