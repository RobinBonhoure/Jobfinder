"use client";

import { type CriteriaEntry, entryError, entryLabel, parseElement } from "@jobhunt/core/domain";
import { type KeyboardEvent, useState } from "react";
import { inputClass } from "../ui";

// Liste d'éléments des Critères de filtrage (ADR-010) : lecture en pastilles, clic pour modifier.

type Draft = { kind: "element"; text: string } | { kind: "exception"; match: string; unless: string };

const toDraft = (entry: CriteriaEntry): Draft =>
  typeof entry === "string"
    ? { kind: "element", text: entry }
    : { kind: "exception", match: entry.match, unless: entry.unless };

const fromDraft = (d: Draft): CriteriaEntry | null => {
  if (d.kind === "element") return d.text.trim() ? d.text.trim() : null;
  if (!d.match.trim()) return null;
  return d.unless.trim() ? { match: d.match.trim(), unless: d.unless.trim() } : d.match.trim();
};

/** Texte d'un élément : Mots-clés séparés par « / » (préfixe suivi de « … »), ou le Motif avancé en code. */
function ElementText({ text, muted }: { text: string; muted?: boolean }) {
  const parsed = parseElement(text);
  if (parsed.kind === "regex") {
    return (
      <span className="inline-flex items-center gap-1">
        <code className="font-mono text-[0.8125rem] break-all">{parsed.source}</code>
        <span className="rounded bg-surface-2 px-1 text-[0.625rem] font-semibold tracking-wide text-ink-3 uppercase">
          avancé
        </span>
      </span>
    );
  }
  return (
    <span className={muted ? "text-ink-2" : "text-ink"}>
      {parsed.keywords.map((k, i) => {
        const prefix = k.endsWith("*");
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: un même mot peut figurer deux fois.
          <span key={i}>
            {i > 0 && <span className="text-ink-3"> / </span>}
            <span title={prefix ? `Commence par « ${k.slice(0, -1)} »` : undefined}>
              {prefix ? `${k.slice(0, -1)}…` : k}
            </span>
          </span>
        );
      })}
    </span>
  );
}

function EntryText({ entry }: { entry: CriteriaEntry }) {
  if (typeof entry === "string") return <ElementText text={entry} />;
  return (
    <>
      <ElementText text={entry.match} />
      <span className="mt-0.5 block text-[0.8125rem]">
        <span className="text-xs font-semibold whitespace-nowrap text-ink-3">sauf si </span>
        <ElementText text={entry.unless} muted />
      </span>
    </>
  );
}

/** Saisie d'un élément (ou d'une exclusion avec Exception) : Entrée valide, Échap annule. */
function EntryEditor({
  initial,
  names,
  onDone,
  onCancel,
}: {
  initial: Draft;
  names: boolean;
  onDone: (entry: CriteriaEntry | null) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const entry = fromDraft(draft);
  const error = entry && !names ? entryError(entry) : null;
  const finish = () => {
    if (!error) onDone(entry);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      finish();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
    }
  };
  const field = `${inputClass} ${names ? "" : "font-mono text-[0.8125rem]"} ${error ? "border-bad!" : ""}`;
  return (
    <fieldset
      className="m-0 min-w-0 space-y-1.5 rounded-md border border-accent/50 bg-sel/40 p-2"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) finish();
      }}
    >
      {draft.kind === "element" ? (
        <input
          // biome-ignore lint/a11y/noAutofocus: l'éditeur s'ouvre sur demande, le focus doit y aller.
          autoFocus
          aria-label="Élément"
          spellCheck={false}
          className={field}
          value={draft.text}
          onChange={(e) => setDraft({ kind: "element", text: e.target.value })}
          onKeyDown={onKey}
        />
      ) : (
        <div className="grid gap-1.5 sm:grid-cols-[auto_1fr] sm:items-center">
          <span className="text-xs text-ink-3">Si le titre contient</span>
          <input
            // biome-ignore lint/a11y/noAutofocus: l'éditeur s'ouvre sur demande, le focus doit y aller.
            autoFocus
            aria-label="Écarter si le texte contient"
            spellCheck={false}
            className={field}
            placeholder="php, symfony"
            value={draft.match}
            onChange={(e) => setDraft({ ...draft, match: e.target.value })}
            onKeyDown={onKey}
          />
          <span className="text-xs text-ink-3">sauf s'il contient</span>
          <input
            aria-label="Sauf s'il contient"
            spellCheck={false}
            className={field}
            placeholder="react, front*"
            value={draft.unless}
            onChange={(e) => setDraft({ ...draft, unless: e.target.value })}
            onKeyDown={onKey}
          />
        </div>
      )}
      <p className={`text-xs ${error ? "text-bad" : "text-ink-3"}`}>
        {error ??
          (names
            ? "Entrée pour valider, Échap pour annuler."
            : "Mots-clés équivalents séparés par des virgules · « * » final = préfixe · /…/ = Motif avancé. Entrée pour valider, Échap pour annuler.")}
      </p>
    </fieldset>
  );
}

export function EntryList({
  id,
  entries,
  onChange,
  counts,
  total,
  match,
  exceptions,
  names,
  placeholder,
}: {
  id: string;
  entries: CriteriaEntry[];
  /** Appelé à chaque modification validée : l'appelant enregistre aussitôt. */
  onChange: (entries: CriteriaEntry[]) => void;
  /** Nombre d'offres récentes trouvées par élément, par libellé (absent pour un élément pas encore enregistré). */
  counts: ReadonlyMap<string, number>;
  total: number;
  /** Correspondance avec l'exemple du testeur (`null` : pas de test en cours). */
  match: (entry: CriteriaEntry) => boolean | null;
  exceptions: boolean;
  /** Noms d'entreprise : pas de Mots-clés ni de validation. */
  names?: boolean;
  placeholder: string;
}) {
  const [editing, setEditing] = useState<number | "new-exception" | null>(null);
  const [draft, setDraft] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const replace = (i: number, entry: CriteriaEntry | null) => {
    setEditing(null);
    const next =
      entry === null ? entries.filter((_, j) => j !== i) : entries.map((e, j) => (j === i ? entry : e));
    if (JSON.stringify(next) !== JSON.stringify(entries)) onChange(next);
  };
  const add = () => {
    const text = draft.trim();
    if (!text) return;
    const error = names ? null : entryError(text);
    if (error) {
      setAddError(error);
      return;
    }
    onChange([...entries, text]);
    setDraft("");
    setAddError(null);
  };

  return (
    <div className="space-y-1">
      <ul className="flex flex-wrap gap-1.5">
        {entries.map((entry, i) => {
          const label = entryLabel(entry);
          const wide = typeof entry !== "string";
          if (editing === i)
            return (
              <li key={label} className="basis-full">
                <EntryEditor
                  initial={toDraft(entry)}
                  names={Boolean(names)}
                  onDone={(e) => replace(i, e)}
                  onCancel={() => setEditing(null)}
                />
              </li>
            );
          const count = counts.get(label);
          const hit = match(entry);
          const invalid = !names && entryError(entry) !== null;
          return (
            <li
              key={label}
              className={`group flex max-w-full items-stretch rounded-md border text-sm transition-colors ${wide ? "basis-full" : ""} ${
                invalid
                  ? "border-bad bg-bad-bg/40"
                  : hit
                    ? "border-good/60 bg-good-bg"
                    : "border-line bg-surface-2/40 hover:border-line-strong"
              }`}
            >
              <button
                type="button"
                title="Modifier (Entrée) · Supprimer (Suppr)"
                className="min-w-0 flex-1 cursor-pointer rounded-l-md py-1 pr-1 pl-2 text-left [overflow-wrap:anywhere]"
                onClick={() => setEditing(i)}
                onKeyDown={(e) => {
                  if (e.key === "Delete" || e.key === "Backspace") {
                    e.preventDefault();
                    replace(i, null);
                  }
                }}
              >
                {hit && (
                  <span className="mr-1 text-xs text-good">
                    <span aria-hidden>✓</span>
                    <span className="sr-only">Correspond à l'exemple</span>
                  </span>
                )}
                {names ? <span>{entry as string}</span> : <EntryText entry={entry} />}
                <span
                  className={`ml-1 font-mono text-[0.6875rem] tabular-nums ${count === 0 ? "font-semibold text-warn" : "text-ink-3"}`}
                  title={
                    count === undefined
                      ? "Compté au prochain chargement"
                      : count === 0
                        ? `Trouvé dans aucune des ${total} offres récentes : cet élément ne sert peut-être à rien.`
                        : `Trouvé dans ${count} des ${total} offres récentes.`
                  }
                >
                  {count ?? "…"}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Supprimer ${label}`}
                title="Supprimer"
                className="cursor-pointer rounded-r-md px-1.5 text-ink-3 opacity-40 group-hover:opacity-100 hover:bg-bad-bg hover:text-bad focus-visible:opacity-100"
                onClick={() => replace(i, null)}
              >
                ×
              </button>
            </li>
          );
        })}
        {editing === "new-exception" && (
          <li className="basis-full">
            <EntryEditor
              initial={{ kind: "exception", match: "", unless: "" }}
              names={false}
              onDone={(e) => {
                setEditing(null);
                if (e) onChange([...entries, e]);
              }}
              onCancel={() => setEditing(null)}
            />
          </li>
        )}
      </ul>
      <div className="flex items-center gap-2 pt-1">
        <input
          id={id}
          spellCheck={false}
          className={`${inputClass} border-dashed ${addError ? "border-bad!" : ""}`}
          placeholder={placeholder}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setAddError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        {exceptions && (
          <button
            type="button"
            className="shrink-0 cursor-pointer rounded px-2 py-1 text-xs whitespace-nowrap text-ink-2 hover:bg-surface-2 hover:text-ink"
            onClick={() => setEditing("new-exception")}
          >
            + Avec exception
          </button>
        )}
      </div>
      {addError && <p className="text-xs text-bad">{addError}</p>}
    </div>
  );
}
