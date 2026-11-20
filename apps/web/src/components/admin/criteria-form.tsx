"use client";

import {
  CRITERIA_GROUPS,
  CRITERIA_LIST_FIELDS,
  type CriteriaDocument,
  type CriteriaEntry,
  type CriteriaListField,
  type CriteriaSample,
  criteriaListInfo,
  entryLabel,
  entryMatches,
  foldSample,
  REMOTE_SCOPES,
  type RemoteScope,
  remoteScopeLabel,
} from "@jobhunt/core/domain";
import { useState } from "react";
import { saveCriteriaAction } from "@/actions/profile";
import { useAutosave, useStatusLabel } from "@/lib/use-autosave";
import { autoGrowClass } from "../form-kit";
import { inputClass } from "../ui";
import { EntryList } from "./entry-list";
import { SettingRow, SettingsSection, StatusText } from "./settings";

const EMPTY_SAMPLE: CriteriaSample = { title: "", location: "", body: "" };

/** Effet d'une liste sur l'exemple testé : ce que le filtre en conclurait. */
function verdictOf(
  field: CriteriaListField,
  hits: number,
): { tone: "good" | "bad" | "neutral"; text: string } {
  const { effect } = criteriaListInfo[field];
  const plural = hits > 1 ? "s" : "";
  if (effect === "require")
    return hits > 0
      ? { tone: "good", text: `${hits} trouvé${plural}` }
      : { tone: "bad", text: "Rien trouvé : écartée" };
  if (effect === "exclude")
    return hits > 0 ? { tone: "bad", text: "Trouvé : écartée" } : { tone: "good", text: "Rien à exclure" };
  if (effect === "local")
    return hits > 0 ? { tone: "good", text: "Localisation proche" } : { tone: "neutral", text: "Pas proche" };
  return { tone: "neutral", text: hits > 0 ? `${hits} trouvé${plural}` : "Rien trouvé" };
}

const VERDICT_TONE = { good: "text-good", bad: "text-bad", neutral: "text-ink-3" } as const;

/**
 * Critères de filtrage (ADR-010) : chaque modification validée est enregistrée tout de suite et réappliquée aux
 * offres ouvertes ; un toast en donne l'effet, avec « Annuler ».
 */
export function CriteriaForm({
  initial,
  hash,
  hits,
}: {
  initial: CriteriaDocument;
  hash: string;
  /** Offres récentes trouvées par élément, pour les Critères enregistrés. */
  hits: { total: number; days: number; counts: Record<CriteriaListField, number[]> };
}) {
  const [doc, setDoc] = useState<CriteriaDocument>(initial);
  const [notes, setNotes] = useState(initial.$comment);
  const [sample, setSample] = useState<CriteriaSample>(EMPTY_SAMPLE);
  const { commit, status } = useAutosave({
    initial,
    hash,
    save: saveCriteriaAction,
    restore: (prev) => {
      setDoc(prev);
      setNotes(prev.$comment);
    },
  });
  const statusLabel = useStatusLabel(status);

  const update = (patch: Partial<CriteriaDocument>) => {
    const next = { ...doc, ...patch };
    setDoc(next);
    commit(next);
  };

  // Compteurs indexés par libellé : un élément déplacé ou modifié garde le sien s'il n'a pas changé.
  const countsOf = (field: CriteriaListField) =>
    new Map(initial[field].map((e, i) => [entryLabel(e), hits.counts[field][i] ?? 0]));

  // Testeur : chaque liste est comparée au texte que le filtre lui applique (titre, description, lieu).
  const testing = Boolean(sample.title.trim() || sample.body.trim() || sample.location.trim());
  const folded = foldSample(sample);
  const matchOf = (field: CriteriaListField) => (entry: CriteriaEntry) => {
    const target = criteriaListInfo[field].target;
    return testing && target ? entryMatches(entry, folded[target]) : null;
  };
  const hitsOf = (field: CriteriaListField) => {
    const target = criteriaListInfo[field].target;
    return target ? doc[field].filter((e) => entryMatches(e, folded[target])).length : 0;
  };
  const rejectedBy = CRITERIA_LIST_FIELDS.filter((f) => {
    const { effect, target } = criteriaListInfo[f];
    if (!target || (target === "location" && !sample.location.trim())) return false;
    return (effect === "require" && hitsOf(f) === 0) || (effect === "exclude" && hitsOf(f) > 0);
  });

  const listRow = (f: CriteriaListField) => {
    const info = criteriaListInfo[f];
    const verdict = testing && info.target ? verdictOf(f, hitsOf(f)) : null;
    return (
      <SettingRow
        key={f}
        label={info.label}
        htmlFor={`criteria-${f}`}
        description={
          <>
            {info.help}
            {verdict && (
              <span className={`mt-1.5 block font-semibold ${VERDICT_TONE[verdict.tone]}`}>
                {verdict.text}
              </span>
            )}
          </>
        }
      >
        <EntryList
          id={`criteria-${f}`}
          entries={doc[f]}
          onChange={(entries) => update({ [f]: entries })}
          counts={countsOf(f)}
          total={hits.total}
          match={matchOf(f)}
          exceptions={info.exceptions}
          names={info.target === null}
          placeholder={info.target === null ? "Ajouter une entreprise…" : "Ajouter : react, react.js"}
        />
      </SettingRow>
    );
  };

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-8">
        <p className="flex flex-wrap items-baseline justify-between gap-3 text-xs text-ink-3">
          <span>
            Chaque modification s'enregistre dès que tu la valides, puis le filtre est réappliqué aux offres
            ouvertes. À droite de chaque élément : le nombre d'offres des {hits.days} derniers jours (
            {hits.total}) où il est trouvé.
          </span>
          <StatusText label={statusLabel} error={status.state === "error"} />
        </p>

        {CRITERIA_GROUPS.map((group) => (
          <SettingsSection key={group.title} title={group.title} description={group.help}>
            {group.effects.includes("local") && (
              <SettingRow
                label="Remote limité à une zone"
                description="Écarte les offres dont le remote est limité à l'une de ces zones. Hybride et sur site sont écartés hors des localisations proches."
              >
                <div className="flex flex-wrap gap-2">
                  {REMOTE_SCOPES.map((s) => {
                    const on = doc.rejectRemoteScopes.includes(s);
                    return (
                      <label
                        key={s}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors ${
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
                            update({
                              rejectRemoteScopes: REMOTE_SCOPES.filter((x) =>
                                x === s
                                  ? e.target.checked
                                  : doc.rejectRemoteScopes.includes(x as RemoteScope),
                              ),
                            })
                          }
                        />
                        <span aria-hidden>{on ? "✕" : "○"}</span>
                        {remoteScopeLabel[s]}
                      </label>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-ink-3">En rouge : zones écartées.</p>
              </SettingRow>
            )}
            {CRITERIA_LIST_FIELDS.filter((f) => group.effects.includes(criteriaListInfo[f].effect)).map(
              listRow,
            )}
          </SettingsSection>
        ))}

        <SettingsSection
          title="Notes"
          description="Texte libre, ignoré par le filtre (préférences, dates des changements)."
        >
          <div className="p-4">
            <textarea
              aria-label="Notes"
              className={`${inputClass} ${autoGrowClass} min-h-20`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => update({ $comment: notes })}
            />
          </div>
        </SettingsSection>
      </div>

      <aside className="space-y-3 rounded-lg border border-line bg-surface p-4 xl:sticky xl:top-6">
        <header>
          <h2 className="font-semibold">Tester sur un exemple</h2>
          <p className="text-xs text-ink-3">
            Colle une offre : les éléments trouvés passent en vert. Remote, contrat et entreprise ne sont pas
            testés ici.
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
              {rejectedBy.length > 0 ? "Écartée par les Critères" : "Gardée par les Critères"}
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
