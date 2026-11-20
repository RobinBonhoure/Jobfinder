"use client";

import {
  type Identity,
  IdentitySchema,
  joinMarkdownSections,
  type MarkdownSection,
  splitMarkdownSections,
} from "@jobhunt/core/domain";
import { useRef, useState } from "react";
import { saveIdentityAction, saveProfileAction } from "@/actions/profile";
import { useSave, useUnsavedChanges } from "@/lib/use-save";
import { autoGrowClass, Field, fieldClass, ListEditor, SaveBar } from "./form-kit";
import { buttonClass, inputClass } from "./ui";

const rescoreLabel = (n: number) =>
  n > 0
    ? `Enregistrer (relance le scoring de ${n} offre${n > 1 ? "s" : ""} ouverte${n > 1 ? "s" : ""})`
    : "Enregistrer";

const IDENTITY_FIELDS = [
  { key: "name", label: "Nom", type: "text", placeholder: "Prénom Nom" },
  { key: "city", label: "Ville", type: "text", placeholder: "Toulouse" },
  { key: "email", label: "E-mail", type: "email", placeholder: "prenom@exemple.fr" },
  { key: "website", label: "Site", type: "url", placeholder: "https://…" },
  { key: "github", label: "GitHub", type: "url", placeholder: "https://github.com/…" },
  { key: "linkedin", label: "LinkedIn", type: "url", placeholder: "https://www.linkedin.com/in/…" },
] as const;

type IdentityTextKey = (typeof IDENTITY_FIELDS)[number]["key"];

/** Premier message d'erreur zod du champ, ou `null`. */
function fieldError(key: IdentityTextKey, value: string): string | null {
  const res = IdentitySchema.shape[key].safeParse(value);
  return res.success ? null : (res.error.issues[0]?.message ?? "Valeur invalide");
}

export function IdentityForm({
  initial,
  hash,
  rescoreCount,
}: {
  initial: Identity;
  hash: string;
  rescoreCount: number;
}) {
  const [draft, setDraft] = useState<Identity>(initial);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const { pending, message, save } = useSave();
  const scope = useRef<HTMLDivElement>(null);

  const value: Identity = { ...draft, languages: draft.languages.map((l) => l.trim()).filter(Boolean) };
  const dirty = JSON.stringify(value) !== JSON.stringify(initial);
  const errors = Object.fromEntries(IDENTITY_FIELDS.map((f) => [f.key, fieldError(f.key, value[f.key])]));
  const invalid = !IdentitySchema.safeParse(value).success;

  const onSave = () => {
    setTouched(new Set(IDENTITY_FIELDS.map((f) => f.key)));
    if (dirty && !invalid && !pending) save(() => saveIdentityAction(value, hash));
  };
  useUnsavedChanges(scope, dirty, onSave);

  return (
    <div ref={scope} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {IDENTITY_FIELDS.map((f) => {
          const id = `identity-${f.key}`;
          const error = touched.has(f.key) ? errors[f.key] : null;
          return (
            <Field key={f.key} id={id} label={f.label} error={error}>
              <input
                id={id}
                type={f.type}
                className={fieldClass(Boolean(error))}
                placeholder={f.placeholder}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                value={draft[f.key]}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                onBlur={() => setTouched(new Set(touched).add(f.key))}
              />
            </Field>
          );
        })}
      </div>
      <Field
        id="identity-languages"
        label="Langues"
        hint="Une langue par ligne, avec le niveau."
        error={value.languages.length === 0 ? "Au moins une langue" : null}
      >
        <ListEditor
          id="identity-languages"
          items={draft.languages}
          onChange={(languages) => setDraft({ ...draft, languages })}
          addPlaceholder="Ajouter une langue : espagnol A2…"
        />
      </Field>
      <SaveBar
        label={rescoreLabel(rescoreCount)}
        dirty={dirty}
        pending={pending}
        message={message}
        blocker={invalid ? "Corrige les champs en rouge" : null}
        onSave={onSave}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Profil (cv.md) : édition section par section, ou en Markdown brut.

type EditableSection = MarkdownSection & { id: number };
type Draft =
  | { mode: "sections"; preamble: string; sections: EditableSection[] }
  | { mode: "markdown"; text: string };

let nextId = 0;
const toSections = (text: string): Draft => {
  const { preamble, sections } = splitMarkdownSections(text);
  return { mode: "sections", preamble, sections: sections.map((s) => ({ ...s, id: nextId++ })) };
};
const textOf = (draft: Draft) => (draft.mode === "markdown" ? draft.text : joinMarkdownSections(draft));

const sectionAnchor = (id: number) => `cv-section-${id}`;

export function ProfileEditor({
  initial,
  hash,
  rescoreCount,
}: {
  initial: string;
  hash: string;
  rescoreCount: number;
}) {
  const [draft, setDraft] = useState<Draft>(() => toSections(initial));
  const { pending, message, save } = useSave();
  const scope = useRef<HTMLDivElement>(null);

  const text = textOf(draft);
  const dirty = text.trim() !== initial.trim();
  const onSave = () => {
    if (dirty && !pending) save(() => saveProfileAction(text, hash));
  };
  useUnsavedChanges(scope, dirty, onSave);

  // Sections modifiées depuis le chargement, repérées par leur titre.
  const saved = new Map(splitMarkdownSections(initial).sections.map((s) => [s.title, s.body]));
  const isChanged = (s: MarkdownSection) => saved.get(s.title.trim())?.trim() !== s.body.trim();

  const modeSwitch = (
    <fieldset className="inline-flex rounded-md border border-line-strong p-0.5 text-xs">
      <legend className="sr-only">Mode d'édition</legend>
      {(
        [
          ["sections", "Sections"],
          ["markdown", "Markdown"],
        ] as const
      ).map(([mode, label]) => (
        <label
          key={mode}
          className={`cursor-pointer rounded px-2.5 py-1 font-medium ${
            draft.mode === mode ? "bg-accent text-accent-ink" : "text-ink-2 hover:bg-surface-2"
          }`}
        >
          <input
            type="radio"
            name="cv-mode"
            className="sr-only"
            checked={draft.mode === mode}
            onChange={() => setDraft(mode === "markdown" ? { mode, text } : toSections(text))}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );

  const saveBar = (
    <SaveBar
      sticky
      label={rescoreLabel(rescoreCount)}
      dirty={dirty}
      pending={pending}
      message={message}
      onSave={onSave}
    />
  );

  if (draft.mode === "markdown") {
    return (
      <div ref={scope} className="space-y-3">
        {modeSwitch}
        <textarea
          lang="fr"
          aria-label="Profil en Markdown"
          className={`${inputClass} min-h-[60vh] resize-y font-mono text-[0.8125rem] leading-relaxed`}
          value={draft.text}
          onChange={(e) => setDraft({ mode: "markdown", text: e.target.value })}
        />
        {saveBar}
      </div>
    );
  }

  const { sections } = draft;
  const setSections = (next: EditableSection[]) => setDraft({ ...draft, sections: next });
  const patch = (id: number, change: Partial<MarkdownSection>) =>
    setSections(sections.map((s) => (s.id === id ? { ...s, ...change } : s)));
  const move = (index: number, delta: -1 | 1) => {
    const next = [...sections];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + delta, 0, item);
    setSections(next);
  };
  const remove = (s: EditableSection) => {
    if (
      s.body.trim() &&
      !window.confirm(`Supprimer la section « ${s.title || "sans titre"} » et son contenu ?`)
    )
      return;
    setSections(sections.filter((x) => x.id !== s.id));
  };
  const addSection = () => {
    const id = nextId++;
    setSections([...sections, { id, title: "", body: "" }]);
    requestAnimationFrame(() => document.getElementById(`${sectionAnchor(id)}-title`)?.focus());
  };
  const goTo = (id: number) => {
    const el = document.getElementById(sectionAnchor(id));
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    el?.querySelector("textarea")?.focus({ preventScroll: true });
  };

  return (
    <div ref={scope} className="grid items-start gap-5 lg:grid-cols-[12rem_minmax(0,1fr)]">
      <nav aria-label="Sections du Profil" className="space-y-2 lg:sticky lg:top-6">
        {modeSwitch}
        <ol className="space-y-0.5 text-sm">
          {sections.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1 text-left text-ink-2 hover:bg-surface-2 hover:text-ink"
                onClick={() => goTo(s.id)}
              >
                <span className="min-w-0 flex-1 truncate">{s.title || "Sans titre"}</span>
                {isChanged(s) && (
                  <span title="Modifiée" className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />
                )}
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className={buttonClass.ghost} onClick={addSection}>
          + Ajouter une section
        </button>
      </nav>

      <div className="min-w-0 space-y-4">
        <div className="space-y-1">
          <label htmlFor="cv-preamble" className="text-xs font-medium text-ink-2">
            Préambule (avant la première section)
          </label>
          <textarea
            id="cv-preamble"
            lang="fr"
            className={`${inputClass} ${autoGrowClass} min-h-16 leading-relaxed`}
            value={draft.preamble}
            onChange={(e) => setDraft({ ...draft, preamble: e.target.value })}
          />
        </div>

        {sections.map((s, i) => (
          <section
            key={s.id}
            id={sectionAnchor(s.id)}
            className="scroll-mt-4 rounded-lg border border-line bg-surface focus-within:border-line-strong"
          >
            <header className="flex items-center gap-2 border-b border-line px-3 py-2">
              <span aria-hidden className="font-mono text-ink-3">
                ##
              </span>
              <input
                id={`${sectionAnchor(s.id)}-title`}
                aria-label="Titre de la section"
                placeholder="Titre de la section"
                className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-base font-semibold outline-none focus:bg-surface-2"
                value={s.title}
                onChange={(e) => patch(s.id, { title: e.target.value })}
              />
              {isChanged(s) && <span className="text-xs text-warn">Modifiée</span>}
              <div className="flex items-center">
                <button
                  type="button"
                  className={buttonClass.ghost}
                  disabled={i === 0}
                  title="Monter"
                  aria-label="Monter la section"
                  onClick={() => move(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={buttonClass.ghost}
                  disabled={i === sections.length - 1}
                  title="Descendre"
                  aria-label="Descendre la section"
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={`${buttonClass.ghost} hover:text-bad`}
                  title="Supprimer"
                  aria-label="Supprimer la section"
                  onClick={() => remove(s)}
                >
                  ×
                </button>
              </div>
            </header>
            <textarea
              lang="fr"
              aria-label={`Contenu de la section ${s.title}`}
              className={`${autoGrowClass} block min-h-24 w-full rounded-b-lg bg-transparent px-4 py-3 leading-relaxed text-ink outline-none`}
              value={s.body}
              onChange={(e) => patch(s.id, { body: e.target.value })}
            />
          </section>
        ))}

        <button type="button" className={buttonClass.secondary} onClick={addSection}>
          + Ajouter une section
        </button>
        {saveBar}
      </div>
    </div>
  );
}
