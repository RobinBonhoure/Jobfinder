"use client";

import { Toast } from "@base-ui/react/toast";
import type { ActionResult } from "@jobhunt/core/domain";
import { useEffect, useRef, useState } from "react";

export type AutosaveStatus =
  | { state: "idle" }
  | { state: "saving" }
  | { state: "saved"; at: number }
  | { state: "error"; message: string };

type SaveFn<T> = (
  value: T,
  hash: string,
) => Promise<ActionResult<{ message: string; detail?: string; hash: string }>>;

/**
 * Enregistrement automatique d'un fichier de profile/ (ADR-009) : chaque `commit` validé (Entrée, sortie de champ)
 * est écrit tout de suite, dans l'ordre, puis confirmé par un toast avec « Annuler ».
 * `restore` remet le formulaire dans l'état annulé.
 */
export function useAutosave<T>({
  initial,
  hash,
  save,
  restore,
}: {
  initial: T;
  hash: string;
  save: SaveFn<T>;
  restore: (value: T) => void;
}) {
  const toasts = Toast.useToastManager();
  const [status, setStatus] = useState<AutosaveStatus>({ state: "idle" });
  const saved = useRef(initial);
  const fileHash = useRef(hash);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const [savedValue, setSavedValue] = useState(initial);

  const same = (a: T, b: T) => JSON.stringify(a) === JSON.stringify(b);

  const commit = (next: T, opts: { undo?: boolean } = {}) => {
    queue.current = queue.current.then(async () => {
      if (same(next, saved.current)) return;
      const previous = saved.current;
      setStatus({ state: "saving" });
      const res = await save(next, fileHash.current);
      if (!res.ok) {
        setStatus({ state: "error", message: res.message });
        toasts.add({
          type: "error",
          title: "Échec de l'enregistrement",
          description: res.message,
          timeout: 0,
        });
        return;
      }
      fileHash.current = res.data.hash;
      saved.current = next;
      setSavedValue(next);
      setStatus({ state: "saved", at: Date.now() });
      const id = toasts.add({
        timeout: opts.undo ? undefined : 10_000,
        title: opts.undo ? "Modification annulée" : res.data.message,
        description: opts.undo ? undefined : res.data.detail,
        actionProps: opts.undo
          ? undefined
          : {
              children: "Annuler",
              onClick: () => {
                toasts.close(id);
                restore(previous);
                commit(previous, { undo: true });
              },
            },
      });
    });
  };

  return { commit, status, saved: savedValue, isSaved: (value: T) => same(value, savedValue) };
}

/** « Enregistré il y a 12 s », rafraîchi tout seul. */
export function useStatusLabel(status: AutosaveStatus): string | null {
  const [, tick] = useState(0);
  useEffect(() => {
    if (status.state !== "saved") return;
    const timer = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(timer);
  }, [status]);
  if (status.state === "saving") return "Enregistrement…";
  if (status.state === "error") return "Échec de l'enregistrement";
  if (status.state !== "saved") return null;
  const s = Math.round((Date.now() - status.at) / 1000);
  if (s < 5) return "Enregistré à l'instant";
  if (s < 60) return `Enregistré il y a ${s} s`;
  return `Enregistré il y a ${Math.round(s / 60)} min`;
}
