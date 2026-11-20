"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import {
  type EntryHeading,
  emptyEntry,
  PROOF_LEVELS,
  type ProfileEntry,
  proofLevelLabel,
  type SectionBody,
  type SkillRow,
  type TimelineItem,
} from "@jobhunt/core/domain";
import { useState } from "react";
import { autoGrowClass } from "../form-kit";
import { inputClass } from "../ui";

// Éditeurs des sections structurées du Profil : fiches (expériences, projets), tableau (compétences), lignes
// datées (formation). Chacun reçoit le corps de la section et renvoie le corps modifié.

export const proseClass = `${inputClass} ${autoGrowClass} leading-relaxed`;
const smallInput = `${inputClass} py-1`;

const move = <T,>(list: T[], i: number, delta: -1 | 1): T[] => {
  const next = [...list];
  const [item] = next.splice(i, 1);
  if (item === undefined) return list;
  next.splice(Math.max(0, Math.min(next.length, i + delta)), 0, item);
  return next;
};

/** Boutons monter / descendre / supprimer d'une ligne ou d'une fiche. */
function RowActions({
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

/** Stack d'une fiche : une pastille par techno ; Entrée ou virgule pour ajouter. */
function StackInput({ items, onChange }: { items: string[]; onChange: (items: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const value = draft.trim();
    if (value) onChange([...items, value]);
    setDraft("");
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2 py-1.5 focus-within:border-accent">
      <span className="text-xs font-medium text-ink-3">Stack</span>
      {items.map((item, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: une même techno peut figurer deux fois.
          key={i}
          className="inline-flex items-center gap-1 rounded bg-surface-2 py-0.5 pr-0.5 pl-1.5 text-[0.8125rem]"
        >
          {item}
          <button
            type="button"
            aria-label={`Retirer ${item}`}
            className="cursor-pointer rounded px-1 text-ink-3 hover:bg-bad-bg hover:text-bad"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
          >
            ×
          </button>
        </span>
      ))}
      <input
        aria-label="Ajouter une techno"
        className="min-w-32 flex-1 bg-transparent py-0.5 text-sm text-ink outline-none placeholder:text-ink-3"
        placeholder="Ajouter une techno…"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || (e.key === "," && !draft.includes("("))) {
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

function HeadingFields({
  heading,
  onChange,
}: {
  heading: EntryHeading;
  onChange: (h: EntryHeading) => void;
}) {
  const field = (label: string, value: string, set: (v: string) => void, className = "") => (
    <label className={`flex min-w-0 flex-col gap-0.5 ${className}`}>
      <span className="text-[0.6875rem] font-medium tracking-wide text-ink-3 uppercase">{label}</span>
      <input className={`${smallInput} font-medium`} value={value} onChange={(e) => set(e.target.value)} />
    </label>
  );
  if (heading.kind === "raw")
    return field("Titre", heading.text, (text) => onChange({ kind: "raw", text }), "flex-1");
  if (heading.kind === "experience")
    return (
      <div className="grid flex-1 gap-2 @md:grid-cols-2 @3xl:grid-cols-[1fr_1fr_12rem]">
        {field("Entreprise", heading.organization, (organization) => onChange({ ...heading, organization }))}
        {field("Poste", heading.role, (role) => onChange({ ...heading, role }))}
        {field("Période", heading.period, (period) => onChange({ ...heading, period }))}
      </div>
    );
  return (
    <div className="grid flex-1 gap-2 @md:grid-cols-2 @3xl:grid-cols-[1fr_7rem_1.4fr_9rem]">
      {field("Nom", heading.name, (name) => onChange({ ...heading, name }))}
      {field("Année", heading.year, (year) => onChange({ ...heading, year }))}
      {field("Lien", heading.link, (link) => onChange({ ...heading, link }))}
      {field("Note", heading.note, (note) => onChange({ ...heading, note }))}
    </div>
  );
}

function EntriesEditor({
  body,
  onChange,
}: {
  body: Extract<SectionBody, { kind: "entries" }>;
  onChange: (b: SectionBody) => void;
}) {
  const noun = body.entryKind === "experience" ? "expérience" : "projet";
  const setEntries = (entries: ProfileEntry[]) => onChange({ ...body, entries });
  const patch = (i: number, change: Partial<ProfileEntry>) =>
    setEntries(body.entries.map((e, j) => (j === i ? { ...e, ...change } : e)));
  return (
    <div className="space-y-3 p-4">
      {body.intro && (
        <textarea
          aria-label="Introduction de la section"
          className={proseClass}
          value={body.intro}
          onChange={(e) => onChange({ ...body, intro: e.target.value })}
        />
      )}
      {body.entries.map((entry, i) => (
        <article
          // biome-ignore lint/suspicious/noArrayIndexKey: fiches sans identifiant stable dans le fichier.
          key={i}
          className="@container space-y-2.5 rounded-lg border border-line bg-canvas/60 p-3"
        >
          <div className="flex items-start gap-2">
            <HeadingFields heading={entry.heading} onChange={(heading) => patch(i, { heading })} />
            <RowActions
              index={i}
              count={body.entries.length}
              label={`la fiche ${i + 1}`}
              onMove={(d) => setEntries(move(body.entries, i, d))}
              onRemove={() => {
                if (
                  entry.content.trim() &&
                  !window.confirm(`Supprimer cette fiche (${noun}) et son contenu ?`)
                )
                  return;
                setEntries(body.entries.filter((_, j) => j !== i));
              }}
            />
          </div>
          {(body.entryKind === "experience" || entry.note) && (
            <input
              aria-label="Note en italique"
              className={`${smallInput} italic`}
              placeholder="Note en italique (contrat, contexte…)"
              value={entry.note}
              onChange={(e) => patch(i, { note: e.target.value })}
            />
          )}
          <textarea
            aria-label="Description et réalisations"
            className={`${proseClass} min-h-16`}
            placeholder="Description et réalisations (Markdown : - pour une liste, **gras**)"
            value={entry.content}
            onChange={(e) => patch(i, { content: e.target.value })}
          />
          <StackInput items={entry.stack} onChange={(stack) => patch(i, { stack })} />
        </article>
      ))}
      <button
        type="button"
        className="cursor-pointer rounded-md px-2 py-1 text-sm text-accent hover:bg-sel"
        onClick={() => setEntries([...body.entries, emptyEntry(body.entryKind)])}
      >
        + Ajouter {body.entryKind === "experience" ? "une expérience" : "un projet"}
      </button>
    </div>
  );
}

/** Domaine d'une compétence : un existant, proposé pendant la frappe, ou un nouveau. */
function DomainInput({
  value,
  domains,
  onChange,
}: {
  value: string;
  domains: string[];
  onChange: (v: string) => void;
}) {
  return (
    <Autocomplete.Root items={domains} value={value} onValueChange={(v) => onChange(v)} openOnInputClick>
      <Autocomplete.Input aria-label="Domaine" className={smallInput} />
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4} className="z-50 outline-none">
          <Autocomplete.Popup className="w-[var(--anchor-width)] min-w-40 rounded-md border border-line-strong bg-surface py-1 shadow-[0_8px_24px_rgb(0_0_0/0.18)]">
            <Autocomplete.List className="max-h-64 overflow-y-auto">
              {(domain: string) => (
                <Autocomplete.Item
                  key={domain}
                  value={domain}
                  className="cursor-pointer px-2.5 py-1.5 text-sm text-ink outline-none data-highlighted:bg-sel"
                >
                  {domain}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}

function SkillsEditor({ rows, onChange }: { rows: SkillRow[]; onChange: (b: SectionBody) => void }) {
  const set = (next: SkillRow[]) => onChange({ kind: "skills", rows: next });
  const patch = (i: number, change: Partial<SkillRow>) =>
    set(rows.map((r, j) => (j === i ? { ...r, ...change } : r)));
  const domains = [...new Set(rows.map((r) => r.domain.trim()).filter(Boolean))];
  return (
    <div className="overflow-x-auto p-4">
      <table className="w-full min-w-[58rem] border-separate border-spacing-y-1 text-sm">
        <thead>
          <tr className="text-left text-[0.6875rem] tracking-wide text-ink-3 uppercase">
            <th className="w-36 pb-1 font-medium">Domaine</th>
            <th className="pb-1 font-medium">Compétence</th>
            <th className="w-[18rem] pb-1 font-medium">Niveau de preuve</th>
            <th className="w-44 pb-1 font-medium">Précision</th>
            <th className="w-20" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const sameDomain = i > 0 && rows[i - 1]?.domain === row.domain;
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: lignes sans identifiant stable dans le fichier.
              <tr key={i} className={sameDomain ? "" : "[&>td]:border-t [&>td]:border-line [&>td]:pt-2"}>
                <td
                  className={`pr-2 align-top ${sameDomain ? "opacity-50 focus-within:opacity-100 hover:opacity-100" : ""}`}
                >
                  <DomainInput
                    value={row.domain}
                    domains={domains}
                    onChange={(domain) => patch(i, { domain })}
                  />
                </td>
                <td className="pr-2 align-top">
                  <input
                    aria-label="Compétence"
                    className={smallInput}
                    value={row.skill}
                    onChange={(e) => patch(i, { skill: e.target.value })}
                  />
                </td>
                <td className="pr-2 align-top">
                  <fieldset className="m-0 flex gap-1 border-0 p-0" aria-label="Niveau de preuve">
                    {PROOF_LEVELS.map((level) => {
                      const on = row.levels.includes(level);
                      return (
                        <label
                          key={level}
                          className={`cursor-pointer rounded-full border px-2 py-0.5 text-xs font-medium transition-colors ${
                            on
                              ? level === "production"
                                ? "border-good/50 bg-good-bg text-good"
                                : "border-accent/50 bg-sel text-accent"
                              : "border-line-strong text-ink-3 hover:text-ink"
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={on}
                            onChange={(e) =>
                              patch(i, {
                                levels: e.target.checked
                                  ? [...row.levels, level]
                                  : row.levels.filter((l) => l !== level),
                              })
                            }
                          />
                          {proofLevelLabel[level]}
                        </label>
                      );
                    })}
                  </fieldset>
                  {row.levels.length === 0 && (
                    <p className="mt-0.5 text-xs text-bad">Choisis au moins un niveau</p>
                  )}
                </td>
                <td className="pr-2 align-top">
                  <input
                    aria-label="Précision"
                    className={smallInput}
                    placeholder="—"
                    value={row.precision}
                    onChange={(e) => patch(i, { precision: e.target.value })}
                  />
                </td>
                <td className="align-top">
                  <RowActions
                    index={i}
                    count={rows.length}
                    label={row.skill || "la compétence"}
                    onMove={(d) => set(move(rows, i, d))}
                    onRemove={() => set(rows.filter((_, j) => j !== i))}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button
        type="button"
        className="mt-2 cursor-pointer rounded-md px-2 py-1 text-sm text-accent hover:bg-sel"
        onClick={() =>
          set([...rows, { domain: rows.at(-1)?.domain ?? "", skill: "", levels: ["perso"], precision: "" }])
        }
      >
        + Ajouter une compétence
      </button>
    </div>
  );
}

function TimelineEditor({ items, onChange }: { items: TimelineItem[]; onChange: (b: SectionBody) => void }) {
  const set = (next: TimelineItem[]) => onChange({ kind: "timeline", items: next });
  const patch = (i: number, change: Partial<TimelineItem>) =>
    set(items.map((it, j) => (j === i ? { ...it, ...change } : it)));
  return (
    <div className="space-y-1.5 p-4">
      {items.map((item, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lignes sans identifiant stable dans le fichier.
        <div key={i} className="flex items-start gap-2">
          <input
            aria-label="Période"
            className={`${smallInput} w-32! shrink-0 font-semibold`}
            placeholder="Année"
            value={item.period}
            onChange={(e) => patch(i, { period: e.target.value })}
          />
          <textarea
            aria-label="Formation"
            rows={1}
            className={`${proseClass} min-w-0 flex-1 py-1`}
            value={item.text}
            onChange={(e) => patch(i, { text: e.target.value.replace(/\n/g, " ") })}
          />
          <RowActions
            index={i}
            count={items.length}
            label={item.period || "la ligne"}
            onMove={(d) => set(move(items, i, d))}
            onRemove={() => set(items.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      <button
        type="button"
        className="cursor-pointer rounded-md px-2 py-1 text-sm text-accent hover:bg-sel"
        onClick={() => set([{ period: "", text: "" }, ...items])}
      >
        + Ajouter une formation
      </button>
    </div>
  );
}

/** Éditeur du corps d'une section, selon sa forme. */
export function SectionBodyEditor({
  title,
  body,
  onChange,
}: {
  title: string;
  body: SectionBody;
  onChange: (b: SectionBody) => void;
}) {
  if (body.kind === "entries") return <EntriesEditor body={body} onChange={onChange} />;
  if (body.kind === "skills") return <SkillsEditor rows={body.rows} onChange={onChange} />;
  if (body.kind === "timeline") return <TimelineEditor items={body.items} onChange={onChange} />;
  return (
    <textarea
      lang="fr"
      aria-label={`Contenu de la section ${title}`}
      className={`${autoGrowClass} block min-h-24 w-full rounded-b-lg bg-transparent px-4 py-3 leading-relaxed text-ink outline-none`}
      value={body.text}
      onChange={(e) => onChange({ kind: "text", text: e.target.value })}
    />
  );
}
