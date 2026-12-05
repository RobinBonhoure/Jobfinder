"use client";

import type { CvLine, StackItem } from "@jobhunt/core/domain";
import { type ReactNode, useState } from "react";
import { autoGrowClass } from "../form-kit";
import { inputClass } from "../ui";

// Briques de l'éditeur du Profil : champs étiquetés « CV » ou « IA », listes de lignes, stack, interrupteurs.

export const textareaClass = `${inputClass} ${autoGrowClass} leading-relaxed`;
export const smallInput = `${inputClass} py-1`;

export const move = <T,>(list: T[], i: number, delta: -1 | 1): T[] => {
  const next = [...list];
  const [item] = next.splice(i, 1);
  if (item === undefined) return list;
  next.splice(Math.max(0, Math.min(next.length, i + delta)), 0, item);
  return next;
};
export const replaceAt = <T,>(list: T[], i: number, item: T): T[] => list.map((x, j) => (j === i ? item : x));
export const removeAt = <T,>(list: T[], i: number): T[] => list.filter((_, j) => j !== i);

/** Où va un champ : imprimé sur le CV, ou lu seulement par les modèles (scoring, lettres). */
export function Where({ cv }: { cv: boolean }) {
  return cv ? (
    <span
      title="Imprimé sur le CV"
      className="rounded bg-sel px-1.5 py-px text-[0.625rem] font-semibold tracking-wide text-accent uppercase"
    >
      CV
    </span>
  ) : (
    <span
      title="Lu seulement par l'IA (scoring, lettres, messages), jamais imprimé"
      className="rounded bg-surface-2 px-1.5 py-px text-[0.625rem] font-semibold tracking-wide text-ink-3 uppercase"
    >
      IA
    </span>
  );
}

/** Champ avec libellé, pastille CV / IA et aide. */
export function Field({
  label,
  cv,
  help,
  error,
  className = "",
  children,
}: {
  label: string;
  cv?: boolean;
  help?: ReactNode;
  error?: string | null;
  className?: string;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: le contrôle est passé en enfant.
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
        {label}
        {cv !== undefined && <Where cv={cv} />}
      </span>
      {children}
      {error ? (
        <span className="text-xs text-bad">{error}</span>
      ) : (
        help && <span className="text-xs text-ink-3">{help}</span>
      )}
    </label>
  );
}

/** Interrupteur « sur le CV ». */
export function OnCvSwitch({
  checked,
  onChange,
  label = "Sur le CV",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-ink-2 select-none">
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="relative h-4 w-7 rounded-full bg-line-strong transition-colors peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40 after:absolute after:top-0.5 after:left-0.5 after:size-3 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-3" />
      {label}
    </label>
  );
}

/** Boutons monter / descendre / supprimer. */
export function RowActions({
  index,
  count,
  label,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  label: string;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}) {
  const btn =
    "cursor-pointer rounded px-1.5 py-0.5 text-ink-3 hover:bg-surface-2 hover:text-ink disabled:cursor-default disabled:opacity-30";
  return (
    <span className="flex shrink-0 items-center">
      <button
        type="button"
        className={btn}
        disabled={index === 0}
        aria-label={`Monter ${label}`}
        onClick={() => onMove(-1)}
      >
        ↑
      </button>
      <button
        type="button"
        className={btn}
        disabled={index === count - 1}
        aria-label={`Descendre ${label}`}
        onClick={() => onMove(1)}
      >
        ↓
      </button>
      <button
        type="button"
        className={`${btn} hover:text-bad`}
        aria-label={`Supprimer ${label}`}
        onClick={onRemove}
      >
        ×
      </button>
    </span>
  );
}

export const addButtonClass =
  "cursor-pointer rounded-md px-2 py-1 text-sm font-medium text-accent hover:bg-sel";

/**
 * Lignes avec une case « CV » chacune (réalisations, centres d'intérêt). Les lignes décochées restent lues
 * par l'IA ; elles sont grisées.
 */
export function CvLinesEditor({
  lines,
  onChange,
  addLabel,
  placeholder,
}: {
  lines: CvLine[];
  onChange: (lines: CvLine[]) => void;
  addLabel: string;
  placeholder: string;
}) {
  return (
    <div className="space-y-1.5">
      {lines.map((l, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lignes sans identifiant stable dans le fichier.
        <div key={i} className="group flex items-start gap-2">
          <label
            className="mt-1.5 flex shrink-0 cursor-pointer items-center"
            title={l.onCv ? "Imprimée sur le CV" : "Lue seulement par l'IA"}
          >
            <input
              type="checkbox"
              className="size-4 cursor-pointer accent-accent"
              aria-label="Sur le CV"
              checked={l.onCv}
              onChange={(e) => onChange(replaceAt(lines, i, { ...l, onCv: e.target.checked }))}
            />
          </label>
          <textarea
            rows={1}
            aria-label={`Ligne ${i + 1}`}
            placeholder={placeholder}
            className={`${textareaClass} py-1 ${l.onCv ? "" : "text-ink-3"}`}
            value={l.text}
            onChange={(e) =>
              onChange(replaceAt(lines, i, { ...l, text: e.target.value.replace(/\n/g, " ") }))
            }
          />
          <span className="opacity-40 group-focus-within:opacity-100 group-hover:opacity-100">
            <RowActions
              index={i}
              count={lines.length}
              label={`la ligne ${i + 1}`}
              onMove={(d) => onChange(move(lines, i, d))}
              onRemove={() => onChange(removeAt(lines, i))}
            />
          </span>
        </div>
      ))}
      <button
        type="button"
        className={addButtonClass}
        onClick={() => onChange([...lines, { text: "", onCv: true }])}
      >
        + {addLabel}
      </button>
    </div>
  );
}

/** Lignes simples (consignes, conditions, synthèse) : une zone de texte par ligne. */
export function LinesEditor({
  lines,
  onChange,
  addLabel,
}: {
  lines: string[];
  onChange: (lines: string[]) => void;
  addLabel: string;
}) {
  return (
    <div className="space-y-1.5">
      {lines.map((l, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lignes sans identifiant stable dans le fichier.
        <div key={i} className="group flex items-start gap-2">
          <span aria-hidden className="mt-1.5 w-4 shrink-0 text-center text-ink-3">
            •
          </span>
          <textarea
            rows={1}
            aria-label={`Ligne ${i + 1}`}
            className={`${textareaClass} py-1`}
            value={l}
            onChange={(e) => onChange(replaceAt(lines, i, e.target.value.replace(/\n/g, " ")))}
          />
          <span className="opacity-40 group-focus-within:opacity-100 group-hover:opacity-100">
            <RowActions
              index={i}
              count={lines.length}
              label={`la ligne ${i + 1}`}
              onMove={(d) => onChange(move(lines, i, d))}
              onRemove={() => onChange(removeAt(lines, i))}
            />
          </span>
        </div>
      ))}
      <button type="button" className={addButtonClass} onClick={() => onChange([...lines, ""])}>
        + {addLabel}
      </button>
    </div>
  );
}

/**
 * Pastilles éditables. Avec `toggle`, un clic sur une pastille la met sur le CV ou l'en retire (pleine = sur
 * le CV) ; sans, ce sont de simples éléments. Entrée ou virgule ajoute, × retire.
 */
export function ChipsInput<T extends string | StackItem>({
  items,
  onChange,
  make,
  placeholder,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  make: (name: string) => T;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");
  const nameOf = (item: T) => (typeof item === "string" ? item : item.name);
  const add = () => {
    const value = draft.trim();
    if (value) onChange([...items, make(value)]);
    setDraft("");
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2 py-1.5 focus-within:border-accent">
      {items.map((item, i) => {
        const toggled = typeof item === "string" ? null : item.onCv;
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: une même techno peut figurer deux fois.
            key={i}
            className={`inline-flex items-center rounded-full border text-[0.8125rem] ${
              toggled === false
                ? "border-dashed border-line-strong text-ink-3"
                : "border-accent/40 bg-sel text-ink"
            }`}
          >
            {toggled === null ? (
              <span className="py-0.5 pl-2.5">{nameOf(item)}</span>
            ) : (
              <button
                type="button"
                className="cursor-pointer py-0.5 pl-2.5"
                title={
                  toggled
                    ? "Sur le CV : clique pour la retirer du CV"
                    : "IA seulement : clique pour la mettre sur le CV"
                }
                aria-pressed={toggled}
                onClick={() => onChange(replaceAt(items, i, { ...(item as StackItem), onCv: !toggled } as T))}
              >
                {nameOf(item)}
              </button>
            )}
            <button
              type="button"
              aria-label={`Retirer ${nameOf(item)}`}
              className="cursor-pointer rounded-full px-1.5 text-ink-3 hover:text-bad"
              onClick={() => onChange(removeAt(items, i))}
            >
              ×
            </button>
          </span>
        );
      })}
      <input
        aria-label={placeholder}
        className="min-w-32 flex-1 bg-transparent py-0.5 text-sm text-ink outline-none placeholder:text-ink-3"
        placeholder={placeholder}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && draft === "" && items.length > 0) {
            onChange(items.slice(0, -1));
          }
        }}
        onBlur={add}
      />
    </div>
  );
}
