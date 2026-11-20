"use client";

import {
  CRITERIA_GROUPS,
  CRITERIA_LIST_FIELDS,
  type CriteriaDocument,
  type CriteriaListField,
  type CriteriaSample,
  criteriaListInfo,
  foldSample,
  patternError,
  patternMatches,
  REMOTE_SCOPES,
  type RemoteScope,
  remoteScopeLabel,
} from "@jobhunt/core/domain";
import { useRef, useState } from "react";
import { saveCriteriaAction } from "@/actions/profile";
import { useSave, useUnsavedChanges } from "@/lib/use-save";
import { autoGrowClass, ListEditor, type RowMatch, SaveBar } from "./form-kit";
import { inputClass } from "./ui";

type Lists = Record<CriteriaListField, string[]>;

const clean = (list: string[]) => list.map((s) => s.trim()).filter(Boolean);

const listsOf = (doc: CriteriaDocument): Lists =>
  Object.fromEntries(CRITERIA_LIST_FIELDS.map((f) => [f, [...doc[f]]])) as Lists;

const comparable = (d: CriteriaDocument) =>
  JSON.stringify([d.$comment.trim(), d.rejectRemoteScopes, ...CRITERIA_LIST_FIELDS.map((f) => d[f])]);

const EMPTY_SAMPLE: CriteriaSample = { title: "", location: "", body: "" };

/** Effet d'une liste sur l'échantillon testé : ce que le filtre en conclurait. */
function verdictOf(
  field: CriteriaListField,
  hits: number,
): { tone: "good" | "bad" | "neutral"; text: string } {
  const { effect } = criteriaListInfo[field];
  if (effect === "require")
    return hits > 0
      ? { tone: "good", text: `${hits} correspondance${hits > 1 ? "s" : ""}` }
      : { tone: "bad", text: "Aucune correspondance : écartée" };
  if (effect === "exclude")
    return hits > 0
      ? { tone: "bad", text: "Correspondance : écartée" }
      : { tone: "good", text: "Rien à exclure" };
  if (effect === "local")
    return hits > 0 ? { tone: "good", text: "Localisation proche" } : { tone: "neutral", text: "Pas proche" };
  return { tone: "neutral", text: hits > 0 ? `${hits} correspondance${hits > 1 ? "s" : ""}` : "Aucune" };
}

const VERDICT_TONE = { good: "text-good", bad: "text-bad", neutral: "text-ink-3" } as const;

/** Critères de filtrage : listes de motifs éditables ligne à ligne, testeur sur un exemple d'offre. */
export function CriteriaForm({ initial, hash }: { initial: CriteriaDocument; hash: string }) {
  const [notes, setNotes] = useState(initial.$comment);
  const [lists, setLists] = useState<Lists>(() => listsOf(initial));
  const [scopes, setScopes] = useState<RemoteScope[]>(initial.rejectRemoteScopes);
  const [sample, setSample] = useState<CriteriaSample>(EMPTY_SAMPLE);
  const { pending, message, save } = useSave();
  const scope = useRef<HTMLDivElement>(null);

  const value: CriteriaDocument = {
    ...(Object.fromEntries(CRITERIA_LIST_FIELDS.map((f) => [f, clean(lists[f])])) as Lists),
    rejectRemoteScopes: REMOTE_SCOPES.filter((s) => scopes.includes(s)),
    $comment: notes.trim(),
  };
  const dirty = comparable(value) !== comparable(initial);
  const invalidCount = CRITERIA_LIST_FIELDS.filter((f) => criteriaListInfo[f].target !== null)
    .flatMap((f) => value[f])
    .filter((p) => patternError(p) !== null).length;
  const blocker =
    invalidCount > 0
      ? `${invalidCount} motif${invalidCount > 1 ? "s" : ""} invalide${invalidCount > 1 ? "s" : ""}`
      : null;

  const onSave = () => {
    if (dirty && !blocker && !pending) save(() => saveCriteriaAction(value, hash));
  };
  useUnsavedChanges(scope, dirty, onSave);

  // Testeur : chaque liste est comparée au texte que le filtre lui applique (titre, description, lieu).
  const testing = Boolean(sample.title.trim() || sample.body.trim() || sample.location.trim());
  const folded = foldSample(sample);
  const matchOf =
    (field: CriteriaListField) =>
    (pattern: string): RowMatch => {
      const target = criteriaListInfo[field].target;
      return testing && target ? patternMatches(pattern, folded[target]) : null;
    };
  const hitsOf = (field: CriteriaListField) => {
    const target = criteriaListInfo[field].target;
    return target ? value[field].filter((p) => patternMatches(p, folded[target])).length : 0;
  };
  const rejectedBy = CRITERIA_LIST_FIELDS.filter((f) => {
    const { effect, target } = criteriaListInfo[f];
    if (!target || (target === "location" && !sample.location.trim())) return false;
    return (effect === "require" && hitsOf(f) === 0) || (effect === "exclude" && hitsOf(f) > 0);
  });

  const listCard = (f: CriteriaListField) => {
    const info = criteriaListInfo[f];
    const verdict = testing && info.target ? verdictOf(f, hitsOf(f)) : null;
    const count = value[f].length;
    return (
      <section key={f} className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4">
        <header className="flex items-baseline justify-between gap-2">
          <label htmlFor={`criteria-${f}`} className="font-semibold">
            {info.label}
          </label>
          <span className={`text-xs ${verdict ? `font-medium ${VERDICT_TONE[verdict.tone]}` : "text-ink-3"}`}>
            {verdict
              ? verdict.text
              : `${count} ${info.target ? "motif" : "entreprise"}${count > 1 ? "s" : ""}`}
          </span>
        </header>
        <p className="text-xs text-ink-3">{info.help}</p>
        <ListEditor
          id={`criteria-${f}`}
          items={lists[f]}
          onChange={(items) => setLists({ ...lists, [f]: items })}
          addPlaceholder={info.target ? "Ajouter un motif (regex)…" : "Ajouter une entreprise…"}
          mono={info.target !== null}
          validate={info.target ? patternError : undefined}
          match={matchOf(f)}
        />
      </section>
    );
  };

  return (
    <div ref={scope} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        {CRITERIA_GROUPS.map((group) => (
          <section key={group.title} className="space-y-2">
            <header>
              <h2 className="text-base font-semibold">{group.title}</h2>
              <p className="text-xs text-ink-3">{group.help}</p>
            </header>
            <div className="grid gap-3 xl:grid-cols-2">
              {group.effects.includes("local") && (
                <section className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4">
                  <h3 className="font-semibold">Remote limité à une zone</h3>
                  <p className="text-xs text-ink-3">
                    Écarte les offres dont le remote est limité à l'une de ces zones. Hybride et sur site sont
                    écartés hors des localisations proches.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {REMOTE_SCOPES.map((s) => {
                      const on = scopes.includes(s);
                      return (
                        <label
                          key={s}
                          className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-sm transition-colors ${
                            on
                              ? "border-bad/50 bg-bad-bg text-bad"
                              : "border-line-strong text-ink-2 hover:bg-surface-2"
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={on}
                            onChange={(e) =>
                              setScopes(e.target.checked ? [...scopes, s] : scopes.filter((x) => x !== s))
                            }
                          />
                          <span aria-hidden>{on ? "✕" : "○"}</span>
                          {remoteScopeLabel[s]}
                        </label>
                      );
                    })}
                  </div>
                  <p className="text-xs text-ink-3">Zones en rouge : offres écartées.</p>
                </section>
              )}
              {CRITERIA_LIST_FIELDS.filter((f) => group.effects.includes(criteriaListInfo[f].effect)).map(
                listCard,
              )}
            </div>
          </section>
        ))}

        <section className="space-y-2 rounded-lg border border-line bg-surface p-4">
          <label htmlFor="criteria-notes" className="font-semibold">
            Notes
          </label>
          <p className="text-xs text-ink-3">
            Texte libre, ignoré par le filtre (préférences, dates des changements).
          </p>
          <textarea
            id="criteria-notes"
            className={`${inputClass} ${autoGrowClass} min-h-20`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </section>

        <SaveBar
          sticky
          label="Enregistrer et réappliquer le filtre"
          dirty={dirty}
          pending={pending}
          message={message}
          blocker={blocker}
          onSave={onSave}
        />
      </div>

      <aside className="space-y-3 rounded-lg border border-line bg-surface p-4 lg:sticky lg:top-6">
        <header>
          <h2 className="font-semibold">Tester sur un exemple</h2>
          <p className="text-xs text-ink-3">
            Colle une offre : les motifs qui correspondent passent en vert, avec les modifications non
            enregistrées. Remote, contrat et entreprise ne sont pas testés ici.
          </p>
        </header>
        <div className="space-y-2">
          <input
            aria-label="Titre de l'offre"
            className={inputClass}
            placeholder="Titre : Développeur React senior (H/F)"
            value={sample.title}
            onChange={(e) => setSample({ ...sample, title: e.target.value })}
          />
          <input
            aria-label="Localisation de l'offre"
            className={inputClass}
            placeholder="Localisation : Toulouse, 31000"
            value={sample.location}
            onChange={(e) => setSample({ ...sample, location: e.target.value })}
          />
          <textarea
            aria-label="Description de l'offre"
            className={`${inputClass} ${autoGrowClass} max-h-72 min-h-24`}
            placeholder="Description de l'offre"
            value={sample.body}
            onChange={(e) => setSample({ ...sample, body: e.target.value })}
          />
        </div>
        {testing && (
          <div
            className={`rounded-md border px-3 py-2 text-sm ${
              rejectedBy.length > 0 ? "border-bad/40 bg-bad-bg" : "border-good/40 bg-good-bg"
            }`}
          >
            <p className={`font-semibold ${rejectedBy.length > 0 ? "text-bad" : "text-good"}`}>
              {rejectedBy.length > 0 ? "Écartée par les motifs" : "Gardée par les motifs"}
            </p>
            {rejectedBy.length > 0 && (
              <ul className="mt-1 list-inside list-disc text-xs text-ink-2">
                {rejectedBy.map((f) => (
                  <li key={f}>{criteriaListInfo[f].label}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {testing && (
          <button
            type="button"
            className="cursor-pointer text-xs text-ink-3 hover:text-ink"
            onClick={() => setSample(EMPTY_SAMPLE)}
          >
            Effacer l'exemple
          </button>
        )}
      </aside>
    </div>
  );
}
