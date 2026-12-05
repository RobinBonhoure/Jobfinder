"use client";

import type { CvTranslations } from "@jobhunt/core/domain";
import { useRef, useState } from "react";
import { saveCvTranslationsAction } from "@/actions/profile";
import { useSave, useUnsavedChanges } from "@/lib/use-save";
import { SaveBar } from "../form-kit";
import { textareaClass } from "./profile-fields";

/**
 * Traductions figées du CV anglais : un texte français, sa traduction. Les textes sans traduction viennent en
 * premier. Les textes identiques dans les deux langues (noms de technos) sont repliés.
 */
export function CvTranslationsForm({
  texts,
  initial,
  hash,
}: {
  /** Textes actuels du CV, dans l'ordre du CV. */
  texts: string[];
  initial: CvTranslations;
  hash: string;
}) {
  const [draft, setDraft] = useState<CvTranslations>(initial);
  const [showSame, setShowSame] = useState(false);
  const { pending, message, save } = useSave();
  const scope = useRef<HTMLDivElement>(null);

  const dirty = texts.some((t) => (draft[t] ?? "").trim() !== (initial[t] ?? "").trim());
  const publish = () => {
    if (!dirty || pending) return;
    save(() => saveCvTranslationsAction(draft, hash));
  };
  useUnsavedChanges(scope, dirty, publish);

  const missing = texts.filter((t) => !initial[t]?.trim());
  const identical = texts.filter((t) => initial[t]?.trim() === t);
  const others = texts.filter((t) => initial[t]?.trim() && initial[t]?.trim() !== t);

  const row = (text: string) => (
    <div key={text} className="grid gap-2 px-4 py-2.5 md:grid-cols-2">
      <p className="text-sm text-ink-2">{text}</p>
      <textarea
        lang="en"
        rows={1}
        aria-label={`Traduction de « ${text} »`}
        placeholder="Traduction anglaise…"
        className={`${textareaClass} py-1 ${initial[text]?.trim() ? "" : "border-warn!"}`}
        value={draft[text] ?? ""}
        onChange={(e) => setDraft({ ...draft, [text]: e.target.value.replace(/\n/g, " ") })}
      />
    </div>
  );

  return (
    <div ref={scope} className="space-y-3">
      <div className="divide-y divide-line rounded-lg border border-line bg-surface">
        <div className="grid gap-2 px-4 py-2 text-[0.6875rem] font-medium tracking-wide text-ink-3 uppercase md:grid-cols-2">
          <span>Français (Profil)</span>
          <span>Anglais (imprimé tel quel)</span>
        </div>
        {missing.map(row)}
        {others.map(row)}
        {identical.length > 0 && (
          <div className="px-4 py-2">
            <button
              type="button"
              className="cursor-pointer text-xs text-accent hover:underline"
              onClick={() => setShowSame(!showSame)}
            >
              {showSame ? "Masquer" : "Afficher"} les {identical.length} textes identiques en anglais (noms de
              technos…)
            </button>
          </div>
        )}
        {showSame && identical.map(row)}
      </div>
      <SaveBar
        sticky
        label="Enregistrer les traductions"
        dirty={dirty}
        pending={pending}
        message={message}
        onSave={publish}
      />
    </div>
  );
}
