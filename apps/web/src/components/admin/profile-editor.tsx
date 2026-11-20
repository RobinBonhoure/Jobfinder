"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Toast } from "@base-ui/react/toast";
import {
  composeProfileText,
  type Identity,
  joinMarkdownSections,
  parseSectionBody,
  type SectionBody,
  serializeSectionBody,
  splitMarkdownSections,
} from "@jobhunt/core/domain";
import { useEffect, useRef, useState } from "react";
import { saveProfileAction } from "@/actions/profile";
import { useSave, useUnsavedChanges } from "@/lib/use-save";
import { SaveBar } from "../form-kit";
import { buttonClass, inputClass } from "../ui";
import { proseClass, SectionBodyEditor } from "./profile-sections";

// Profil (profile/cv.md) : sections structurées quand leur forme est reconnue, brouillon gardé dans le navigateur,
// publication explicite (elle relance le scoring des offres ouvertes).

type DraftSection = { id: number; title: string; body: SectionBody };
type Draft =
  | { mode: "sections"; preamble: string; sections: DraftSection[] }
  | { mode: "markdown"; text: string };

/** Identifiants des sections : leur position au découpage (identique côté serveur et navigateur). */
const toSections = (text: string): Draft => {
  const { preamble, sections } = splitMarkdownSections(text);
  return {
    mode: "sections",
    preamble,
    sections: sections.map((s, i) => ({ id: i, title: s.title, body: parseSectionBody(s.title, s.body) })),
  };
};
const textOf = (d: Draft) =>
  d.mode === "markdown"
    ? d.text
    : joinMarkdownSections({
        preamble: d.preamble,
        sections: d.sections.map((s) => ({ title: s.title, body: serializeSectionBody(s.body) })),
      });

const STORAGE_KEY = "jobhunt.profile-draft";
type Stored = { baseHash: string; text: string };

function readStored(): Stored | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    return null;
  }
}
function writeStored(value: Stored | null) {
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Stockage indisponible (navigation privée) : le brouillon n'est simplement pas gardé.
  }
}

const SHAPE_HINT: Record<SectionBody["kind"], string | null> = {
  entries: "fiches",
  skills: "tableau",
  timeline: "lignes",
  text: null,
};

export function ProfileEditor({
  initial,
  hash,
  identity,
  rescoreCount,
}: {
  initial: string;
  hash: string;
  identity: Identity;
  rescoreCount: number;
}) {
  const [draft, setDraft] = useState<Draft>(() => toSections(initial));
  const [restored, setRestored] = useState<"same" | "stale" | null>(null);
  const [staleText, setStaleText] = useState<string | null>(null);
  const { pending, message, save } = useSave();
  const toasts = Toast.useToastManager();
  const scope = useRef<HTMLDivElement>(null);

  const text = textOf(draft);
  const dirty = text.trim() !== initial.trim();

  // Brouillon : repris au chargement, gardé à chaque modification, effacé à la publication.
  // Lecture au montage seulement : le brouillon stocké ne doit pas écraser une saisie en cours.
  // biome-ignore lint/correctness/useExhaustiveDependencies: lecture initiale seulement.
  useEffect(() => {
    const stored = readStored();
    if (!stored || stored.text.trim() === initial.trim()) return;
    if (stored.baseHash === hash) {
      setDraft(toSections(stored.text));
      setRestored("same");
    } else {
      setStaleText(stored.text);
      setRestored("stale");
    }
  }, []);
  useEffect(() => {
    if (restored === "stale") return;
    writeStored(dirty ? { baseHash: hash, text } : null);
  }, [text, dirty, hash, restored]);

  // Sections modifiées depuis le chargement, repérées par leur titre.
  const saved = new Map(splitMarkdownSections(initial).sections.map((s) => [s.title, s.body]));
  const sectionText = (s: DraftSection) => serializeSectionBody(s.body);
  const isChanged = (s: DraftSection) => saved.get(s.title.trim())?.trim() !== sectionText(s).trim();
  const changedCount =
    draft.mode === "sections"
      ? draft.sections.filter(isChanged).length +
        [...saved.keys()].filter((t) => !draft.sections.some((s) => s.title.trim() === t)).length
      : 0;
  const missingLevel =
    draft.mode === "sections" &&
    draft.sections.some(
      (s) => s.body.kind === "skills" && s.body.rows.some((r) => r.skill.trim() && r.levels.length === 0),
    );

  const publish = () => {
    if (!dirty || pending || missingLevel) return;
    save(async () => {
      const res = await saveProfileAction(text, hash);
      if (res.ok) {
        writeStored(null);
        toasts.add({ title: res.data.message, description: res.data.detail, timeout: 8000 });
      }
      return res;
    });
  };
  useUnsavedChanges(scope, dirty, publish);

  const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;
  const publishLabel = [
    "Publier",
    changedCount > 0
      ? plural(changedCount, "section modifiée").replace(
          "modifiée",
          changedCount > 1 ? "modifiées" : "modifiée",
        )
      : null,
    rescoreCount > 0 ? `relance le scoring de ${plural(rescoreCount, "offre")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const modeSwitch = (
    <fieldset className="m-0 inline-flex rounded-md border border-line-strong p-0.5 text-xs">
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

  const preview = (
    <Dialog.Root>
      <Dialog.Trigger className={buttonClass.secondary}>Ce que lit le LLM</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/30 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed inset-y-0 right-0 z-50 flex w-[min(48rem,100vw)] flex-col border-l border-line-strong bg-surface shadow-[0_0_40px_rgb(0_0_0/0.3)] transition-transform data-ending-style:translate-x-full data-starting-style:translate-x-full">
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <Dialog.Title className="text-base font-semibold">Ce que lit le LLM</Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-ink-3">
                Le Profil tel qu'il sera envoyé au scoring et aux rédacteurs : l'Identité, puis cv.md
                {dirty ? ", brouillon compris." : "."}
              </Dialog.Description>
            </div>
            <Dialog.Close className={buttonClass.ghost}>Fermer</Dialog.Close>
          </header>
          <pre className="flex-1 overflow-y-auto px-5 py-4 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-ink">
            {composeProfileText(identity, text)}
          </pre>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );

  const banner = restored && (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm ${
        restored === "same" ? "border-accent/30 bg-sel" : "border-warn/40 bg-warn-bg"
      }`}
    >
      <span>
        {restored === "same"
          ? "Brouillon non publié repris."
          : "Un brouillon non publié existe, mais cv.md a changé depuis (VS Code ?). Le reprendre écraserait ces changements à la publication."}
      </span>
      <span className="flex gap-2">
        {restored === "stale" && staleText && (
          <button
            type="button"
            className={buttonClass.secondary}
            onClick={() => {
              setDraft(toSections(staleText));
              setRestored("same");
            }}
          >
            Reprendre quand même
          </button>
        )}
        <button
          type="button"
          className={buttonClass.ghost}
          onClick={() => {
            if (
              restored === "same" &&
              !window.confirm("Abandonner le brouillon et revenir au Profil publié ?")
            )
              return;
            writeStored(null);
            setDraft(toSections(initial));
            setRestored(null);
          }}
        >
          Abandonner le brouillon
        </button>
      </span>
    </div>
  );

  const saveBar = (
    <SaveBar
      sticky
      label={publishLabel}
      dirty={dirty}
      pending={pending}
      message={message}
      blocker={missingLevel ? "Une compétence n'a aucun niveau de preuve" : null}
      onSave={publish}
    />
  );

  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-ink-3">
        Les modèles ne connaissent que ce qui est écrit ici. Les modifications restent un brouillon (gardé
        dans ce navigateur) jusqu'à « Publier ».
      </p>
      {preview}
    </div>
  );

  if (draft.mode === "markdown") {
    return (
      <div ref={scope} className="space-y-3">
        {banner}
        {toolbar}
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
  const setSections = (next: DraftSection[]) => setDraft({ ...draft, sections: next });
  const patch = (id: number, change: Partial<DraftSection>) =>
    setSections(sections.map((s) => (s.id === id ? { ...s, ...change } : s)));
  const moveSection = (index: number, delta: -1 | 1) => {
    const next = [...sections];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + delta, 0, item);
    setSections(next);
  };
  const removeSection = (s: DraftSection) => {
    if (
      sectionText(s).trim() &&
      !window.confirm(`Supprimer la section « ${s.title || "sans titre"} » et son contenu ?`)
    )
      return;
    setSections(sections.filter((x) => x.id !== s.id));
  };
  const addSection = () => {
    const id = Math.max(-1, ...sections.map((s) => s.id)) + 1;
    setSections([...sections, { id, title: "", body: { kind: "text", text: "" } }]);
    requestAnimationFrame(() => document.getElementById(`cv-section-${id}-title`)?.focus());
  };
  const goTo = (id: number) =>
    document.getElementById(`cv-section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div ref={scope} className="space-y-4">
      {banner}
      {toolbar}
      <div className="grid items-start gap-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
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
              className={`${proseClass} min-h-16`}
              value={draft.preamble}
              onChange={(e) => setDraft({ ...draft, preamble: e.target.value })}
            />
          </div>

          {sections.map((s, i) => (
            <section
              key={s.id}
              id={`cv-section-${s.id}`}
              className="scroll-mt-4 rounded-lg border border-line bg-surface focus-within:border-line-strong"
            >
              <header className="flex items-center gap-2 border-b border-line px-3 py-2">
                <span aria-hidden className="font-mono text-ink-3">
                  ##
                </span>
                <input
                  id={`cv-section-${s.id}-title`}
                  aria-label="Titre de la section"
                  placeholder="Titre de la section"
                  className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-base font-semibold outline-none focus:bg-surface-2"
                  value={s.title}
                  onChange={(e) => patch(s.id, { title: e.target.value })}
                />
                {SHAPE_HINT[s.body.kind] && (
                  <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[0.6875rem] text-ink-3">
                    {SHAPE_HINT[s.body.kind]}
                  </span>
                )}
                {isChanged(s) && <span className="text-xs text-warn">Modifiée</span>}
                <span className="flex items-center">
                  <button
                    type="button"
                    className={buttonClass.ghost}
                    disabled={i === 0}
                    aria-label="Monter la section"
                    onClick={() => moveSection(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={buttonClass.ghost}
                    disabled={i === sections.length - 1}
                    aria-label="Descendre la section"
                    onClick={() => moveSection(i, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={`${buttonClass.ghost} hover:text-bad`}
                    aria-label="Supprimer la section"
                    onClick={() => removeSection(s)}
                  >
                    ×
                  </button>
                </span>
              </header>
              <SectionBodyEditor title={s.title} body={s.body} onChange={(body) => patch(s.id, { body })} />
            </section>
          ))}

          <button type="button" className={buttonClass.secondary} onClick={addSection}>
            + Ajouter une section
          </button>
          {saveBar}
        </div>
      </div>
    </div>
  );
}
