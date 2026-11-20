"use client";

import {
  CRITERIA_LIST_FIELDS,
  type CriteriaDocument,
  type CriteriaListField,
  criteriaListInfo,
  linesToList,
  REMOTE_SCOPES,
  type RemoteScope,
  remoteScopeLabel,
} from "@jobhunt/core/domain";
import { useState } from "react";
import { saveCriteriaAction } from "@/actions/profile";
import { useSave } from "@/lib/use-save";
import { SaveRow } from "./profile-forms";
import { inputClass } from "./ui";

type Lists = Record<CriteriaListField, string>;

const listsOf = (doc: CriteriaDocument): Lists =>
  Object.fromEntries(CRITERIA_LIST_FIELDS.map((f) => [f, doc[f].join("\n")])) as Lists;

/** Critères de filtrage : une liste par champ, un motif par ligne (regex, sans échappement JSON). */
export function CriteriaForm({ initial, hash }: { initial: CriteriaDocument; hash: string }) {
  const [notes, setNotes] = useState(initial.$comment);
  const [lists, setLists] = useState<Lists>(() => listsOf(initial));
  const [scopes, setScopes] = useState<RemoteScope[]>(initial.rejectRemoteScopes);
  const { pending, message, save } = useSave();

  const value: CriteriaDocument = {
    ...(Object.fromEntries(CRITERIA_LIST_FIELDS.map((f) => [f, linesToList(lists[f])])) as Record<
      CriteriaListField,
      string[]
    >),
    rejectRemoteScopes: REMOTE_SCOPES.filter((s) => scopes.includes(s)),
    $comment: notes.trim(),
  };
  const comparable = (d: CriteriaDocument) =>
    JSON.stringify([d.$comment.trim(), d.rejectRemoteScopes, ...CRITERIA_LIST_FIELDS.map((f) => d[f])]);
  const dirty = comparable(value) !== comparable(initial);

  const saveRow = (
    <SaveRow
      label="Enregistrer et réappliquer le filtre"
      dirty={dirty}
      pending={pending}
      message={message}
      onSave={() => save(() => saveCriteriaAction(value, hash))}
    />
  );

  return (
    <div className="space-y-5">
      {saveRow}

      <section className="space-y-2 rounded-lg border border-line bg-surface p-4">
        <h2 className="eyebrow">Remote</h2>
        <p className="text-xs text-ink-3">
          Écarte les offres dont le remote est limité à l'une de ces zones. Hybride et sur site sont écartés
          hors des localisations proches.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5">
          {REMOTE_SCOPES.map((s) => (
            <label key={s} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                className="cursor-pointer accent-accent"
                checked={scopes.includes(s)}
                onChange={(e) => setScopes(e.target.checked ? [...scopes, s] : scopes.filter((x) => x !== s))}
              />
              {remoteScopeLabel[s]}
            </label>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {CRITERIA_LIST_FIELDS.map((f) => {
          const count = linesToList(lists[f]).length;
          return (
            <section key={f} className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4">
              <header className="flex items-baseline justify-between gap-2">
                <h2 className="eyebrow">{criteriaListInfo[f].label}</h2>
                <span className="text-xs text-ink-3">
                  {count} {f === "companyExclusions" ? "entreprise(s)" : "motif(s)"}
                </span>
              </header>
              <p className="text-xs text-ink-3">{criteriaListInfo[f].help}</p>
              <textarea
                spellCheck={false}
                className={`${inputClass} flex-1 resize-y font-mono text-[0.8125rem] leading-relaxed whitespace-pre`}
                rows={Math.min(Math.max(count + 1, 4), 14)}
                value={lists[f]}
                onChange={(e) => setLists({ ...lists, [f]: e.target.value })}
              />
            </section>
          );
        })}
      </div>

      <section className="space-y-2 rounded-lg border border-line bg-surface p-4">
        <h2 className="eyebrow">Notes</h2>
        <p className="text-xs text-ink-3">
          Texte libre, ignoré par le filtre (préférences, dates des changements).
        </p>
        <textarea
          className={`${inputClass} resize-y`}
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </section>

      {saveRow}
    </div>
  );
}
