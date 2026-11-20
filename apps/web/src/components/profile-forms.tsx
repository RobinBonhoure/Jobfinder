"use client";

import { type Identity, linesToList } from "@jobhunt/core/domain";
import { type ReactNode, useState } from "react";
import { saveIdentityAction, saveProfileAction } from "@/actions/profile";
import { useSave } from "@/lib/use-save";
import { buttonClass, inputClass } from "./ui";

/** Bouton d'enregistrement, état « modifié » et message de retour, communs aux formulaires de profile/. */
export function SaveRow({
  label,
  dirty,
  pending,
  message,
  onSave,
}: {
  label: string;
  dirty: boolean;
  pending: boolean;
  message: { ok: boolean; text: string } | null;
  onSave: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={buttonClass.primary} disabled={pending || !dirty} onClick={onSave}>
        {pending ? "Enregistrement…" : label}
      </button>
      {dirty && !pending && <span className="text-xs text-warn">Modifications non enregistrées</span>}
      {message && <span className={`text-xs ${message.ok ? "text-good" : "text-bad"}`}>{message.text}</span>}
    </div>
  );
}

const rescoreLabel = (n: number) =>
  n > 0
    ? `Enregistrer (relance le scoring de ${n} offre${n > 1 ? "s" : ""} ouverte${n > 1 ? "s" : ""})`
    : "Enregistrer";

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-ink-2">
        {label}
      </label>
      {children}
    </div>
  );
}

const IDENTITY_FIELDS = [
  { key: "name", label: "Nom", type: "text" },
  { key: "city", label: "Ville", type: "text" },
  { key: "email", label: "E-mail", type: "email" },
  { key: "website", label: "Site", type: "url" },
  { key: "github", label: "GitHub", type: "url" },
  { key: "linkedin", label: "LinkedIn", type: "url" },
] as const;

type IdentityText = Omit<Identity, "languages">;

export function IdentityForm({
  initial,
  hash,
  rescoreCount,
}: {
  initial: Identity;
  hash: string;
  rescoreCount: number;
}) {
  const { languages: initialLanguages, ...initialText } = initial;
  const [fields, setFields] = useState<IdentityText>(initialText);
  const [languages, setLanguages] = useState(initialLanguages.join("\n"));
  const { pending, message, save } = useSave();

  const value: Identity = { ...fields, languages: linesToList(languages) };
  const dirty = JSON.stringify(value) !== JSON.stringify(initial);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {IDENTITY_FIELDS.map((f) => (
          <Field key={f.key} id={`identity-${f.key}`} label={f.label}>
            <input
              id={`identity-${f.key}`}
              type={f.type}
              className={inputClass}
              value={fields[f.key]}
              onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}
            />
          </Field>
        ))}
      </div>
      <Field id="identity-languages" label="Langues (une par ligne, avec le niveau)">
        <textarea
          id="identity-languages"
          className={`${inputClass} resize-y`}
          rows={Math.max(2, languages.split("\n").length)}
          value={languages}
          onChange={(e) => setLanguages(e.target.value)}
        />
      </Field>
      <SaveRow
        label={rescoreLabel(rescoreCount)}
        dirty={dirty}
        pending={pending}
        message={message}
        onSave={() => save(() => saveIdentityAction(value, hash))}
      />
    </div>
  );
}

export function ProfileEditor({
  initial,
  hash,
  rescoreCount,
}: {
  initial: string;
  hash: string;
  rescoreCount: number;
}) {
  const [text, setText] = useState(initial);
  const { pending, message, save } = useSave();
  const dirty = text.trim() !== initial.trim();

  return (
    <div className="space-y-3">
      <textarea
        lang="fr"
        className={`${inputClass} min-h-[60vh] resize-y font-mono text-[0.8125rem] leading-relaxed`}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <SaveRow
        label={rescoreLabel(rescoreCount)}
        dirty={dirty}
        pending={pending}
        message={message}
        onSave={() => save(() => saveProfileAction(text, hash))}
      />
    </div>
  );
}
