"use client";

import { type ClipboardEvent, type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import { buttonClass, inputClass } from "./ui";

// Briques des formulaires de profile/ (Profil, Identité, Critères) : barre d'enregistrement, champ, liste.

/** Zone de texte qui grandit avec son contenu (CSS `field-sizing`, sans JS). */
export const autoGrowClass = "field-sizing-content resize-none";

/**
 * Bouton d'enregistrement, état « modifié » et message de retour.
 * `sticky` : collée au bas de la zone de défilement, pour les formulaires longs.
 */
export function SaveBar({
  label,
  dirty,
  pending,
  message,
  blocker,
  sticky,
  onSave,
}: {
  label: string;
  dirty: boolean;
  pending: boolean;
  message: { ok: boolean; text: string } | null;
  /** Raison qui empêche d'enregistrer (champ invalide…). */
  blocker?: string | null;
  sticky?: boolean;
  onSave: () => void;
}) {
  const status = pending ? null : blocker && dirty ? (
    <span className="text-xs font-medium text-bad">{blocker}</span>
  ) : dirty ? (
    <span className="text-xs text-warn">Modifications non enregistrées</span>
  ) : null;
  return (
    <div
      className={
        // Collée au bas seulement quand il y a quelque chose à enregistrer : sinon elle masquerait le contenu.
        sticky && (dirty || pending)
          ? "sticky bottom-0 z-10 flex flex-wrap items-center gap-3 rounded-t-lg border border-b-0 border-line-strong bg-surface px-4 py-2.5 shadow-[0_-4px_16px_rgb(0_0_0/0.12)]"
          : "flex flex-wrap items-center gap-3"
      }
    >
      <button
        type="button"
        className={buttonClass.primary}
        disabled={pending || !dirty || Boolean(blocker)}
        onClick={onSave}
      >
        {pending ? "Enregistrement…" : label}
      </button>
      {status}
      {dirty && !pending && !blocker && (
        <span className="text-xs text-ink-3">
          <kbd>Ctrl</kbd> + <kbd>S</kbd>
        </span>
      )}
      {message && !dirty && (
        <span className={`text-xs ${message.ok ? "text-good" : "text-bad"}`}>{message.text}</span>
      )}
      {message && !message.ok && dirty && <span className="text-xs text-bad">{message.text}</span>}
    </div>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string | null;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-ink-2">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-bad">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-ink-3">{hint}</p>
      )}
    </div>
  );
}

/** Classe d'un champ, bordure rouge s'il est invalide. */
export const fieldClass = (invalid: boolean) =>
  `${inputClass} ${invalid ? "border-bad! focus:ring-bad/25!" : ""}`;

/** Correspondance d'une ligne avec l'échantillon du testeur de critères (`null` : pas de test en cours). */
export type RowMatch = boolean | null;

/**
 * Liste éditable, un élément par ligne : modifier, supprimer, ajouter (Entrée ; un collage de plusieurs lignes
 * ajoute plusieurs éléments). « Texte » bascule sur une zone de texte pour les modifications en masse.
 * Les lignes vides sont gardées pendant la saisie ; l'appelant les écarte à l'enregistrement.
 */
export function ListEditor({
  id,
  items,
  onChange,
  addPlaceholder,
  mono,
  validate,
  match,
}: {
  id: string;
  items: string[];
  onChange: (items: string[]) => void;
  addPlaceholder: string;
  mono?: boolean;
  validate?: (item: string) => string | null;
  match?: (item: string) => RowMatch;
}) {
  const [bulk, setBulk] = useState(false);
  const [draft, setDraft] = useState("");
  const rows = useRef<Array<HTMLTextAreaElement | null>>([]);
  const addInput = useRef<HTMLInputElement>(null);
  const font = mono ? "font-mono text-[0.8125rem]" : "";

  const counts = new Map<string, number>();
  for (const it of items) if (it.trim()) counts.set(it.trim(), (counts.get(it.trim()) ?? 0) + 1);

  const add = (text: string) => {
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    onChange([...items, ...lines]);
    setDraft("");
  };
  const update = (i: number, value: string) => onChange(items.map((it, j) => (j === i ? value : it)));
  const remove = (i: number) => {
    onChange(items.filter((_, j) => j !== i));
    (rows.current[i + 1] ?? rows.current[i - 1] ?? addInput.current)?.focus();
  };

  const onRowKey = (i: number) => (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      (rows.current[i + 1] ?? addInput.current)?.focus();
    } else if (e.key === "Backspace" && items[i] === "") {
      e.preventDefault();
      remove(i);
    }
  };
  const onAddKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      add(draft);
    } else if (e.key === "ArrowUp" || (e.key === "Backspace" && draft === "")) {
      const last = rows.current[items.length - 1];
      if (last) {
        e.preventDefault();
        last.focus();
      }
    }
  };
  const onAddPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (!text.includes("\n")) return;
    e.preventDefault();
    add(text);
  };

  if (bulk) {
    return (
      <div className="flex flex-col gap-1.5">
        <textarea
          id={id}
          spellCheck={false}
          className={`${inputClass} ${font} min-h-24 resize-y leading-relaxed whitespace-pre`}
          rows={Math.min(Math.max(items.length + 1, 4), 16)}
          value={items.join("\n")}
          onChange={(e) => onChange(e.target.value.split("\n"))}
        />
        <div className="flex justify-between text-xs text-ink-3">
          <span>Un élément par ligne.</span>
          <button type="button" className={buttonClass.ghost} onClick={() => setBulk(false)}>
            Revenir à la liste
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <ul className="flex flex-col gap-1">
        {items.map((item, i) => {
          const error = item.trim() ? (validate?.(item) ?? null) : null;
          const duplicate = (counts.get(item.trim()) ?? 0) > 1;
          const hit = item.trim() && !error ? (match?.(item) ?? null) : null;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: lignes contrôlées, l'index est la seule identité.
            <li key={i} className="group">
              <div
                className={`flex items-start gap-1 rounded-md border pr-1 transition-colors ${
                  error
                    ? "border-bad bg-bad-bg/40"
                    : hit
                      ? "border-good/50 bg-good-bg"
                      : "border-line-strong bg-surface focus-within:border-accent"
                }`}
              >
                <span
                  aria-hidden
                  className={`w-5 shrink-0 pt-1 text-center text-xs ${hit ? "text-good" : "text-transparent"}`}
                >
                  ✓
                </span>
                <textarea
                  ref={(el) => {
                    rows.current[i] = el;
                  }}
                  rows={1}
                  spellCheck={false}
                  aria-label={`Élément ${i + 1}`}
                  aria-invalid={Boolean(error)}
                  className={`${autoGrowClass} min-w-0 flex-1 bg-transparent py-1 text-sm text-ink break-all outline-none ${font}`}
                  value={item}
                  onChange={(e) => update(i, e.target.value.replace(/\n/g, ""))}
                  onKeyDown={onRowKey(i)}
                />
                <button
                  type="button"
                  aria-label={`Supprimer l'élément ${i + 1}`}
                  title="Supprimer"
                  className="mt-0.5 cursor-pointer rounded px-1.5 text-ink-3 opacity-40 group-hover:opacity-100 hover:bg-bad-bg hover:text-bad focus-visible:opacity-100"
                  onClick={() => remove(i)}
                >
                  ×
                </button>
              </div>
              {(error || duplicate) && (
                <p className={`mt-0.5 pl-6 text-xs ${error ? "text-bad" : "text-warn"}`}>
                  {error ? `Motif invalide : ${error}` : "Doublon"}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-1">
        <span aria-hidden className="w-5 shrink-0 text-center text-ink-3">
          +
        </span>
        <input
          id={id}
          ref={addInput}
          spellCheck={false}
          className={`${inputClass} ${font} border-dashed`}
          placeholder={addPlaceholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onAddKey}
          onPaste={onAddPaste}
          onBlur={() => add(draft)}
        />
      </div>
      <div className="flex justify-end">
        <button type="button" className={buttonClass.ghost} onClick={() => setBulk(true)}>
          Modifier en texte
        </button>
      </div>
    </div>
  );
}
