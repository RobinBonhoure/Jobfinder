"use client";

import { type Identity, IdentitySchema } from "@jobhunt/core/domain";
import { type FocusEvent, type KeyboardEvent, useRef, useState } from "react";
import { saveIdentityAction } from "@/actions/profile";
import { useAutosave, useStatusLabel } from "@/lib/use-autosave";
import { useUnsavedChanges } from "@/lib/use-save";
import { fieldClass, ListEditor } from "../form-kit";
import { SettingRow, SettingsSection, StatusText } from "./settings";

const IDENTITY_FIELDS = [
  {
    key: "name",
    label: "Nom",
    type: "text",
    placeholder: "Prénom Nom",
    help: "En-tête des CV et signatures.",
  },
  { key: "city", label: "Ville", type: "text", placeholder: "Toulouse", help: "Affichée sous le nom." },
  { key: "email", label: "E-mail", type: "email", placeholder: "prenom@exemple.fr" },
  { key: "website", label: "Site", type: "url", placeholder: "https://…" },
  { key: "github", label: "GitHub", type: "url", placeholder: "https://github.com/…" },
  { key: "linkedin", label: "LinkedIn", type: "url", placeholder: "https://www.linkedin.com/in/…" },
] as const;

type IdentityTextKey = (typeof IDENTITY_FIELDS)[number]["key"];

function fieldError(key: IdentityTextKey, value: string): string | null {
  const res = IdentitySchema.shape[key].safeParse(value);
  return res.success ? null : (res.error.issues[0]?.message ?? "Valeur invalide");
}

const cleanLanguages = (list: string[]) => list.map((l) => l.trim()).filter(Boolean);

/** Identité : chaque champ s'enregistre quand on le quitte (ou Entrée), s'il est valide. */
export function IdentityForm({ initial, hash }: { initial: Identity; hash: string }) {
  const [draft, setDraft] = useState<Identity>(initial);
  const [errors, setErrors] = useState<Partial<Record<IdentityTextKey | "languages", string>>>({});
  const scope = useRef<HTMLDivElement>(null);
  const { commit, status, isSaved } = useAutosave({
    initial,
    hash,
    save: saveIdentityAction,
    restore: setDraft,
  });
  const statusLabel = useStatusLabel(status);

  const value: Identity = { ...draft, languages: cleanLanguages(draft.languages) };
  const dirty = !isSaved(value);

  /** Enregistre le brouillon s'il est entièrement valide ; sinon affiche l'erreur du champ concerné. */
  const commitDraft = (next: Identity = draft) => {
    const clean = { ...next, languages: cleanLanguages(next.languages) };
    const nextErrors: typeof errors = {};
    for (const f of IDENTITY_FIELDS) {
      const e = fieldError(f.key, clean[f.key]);
      if (e) nextErrors[f.key] = e;
    }
    if (clean.languages.length === 0) nextErrors.languages = "Au moins une langue";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) commit(clean);
  };
  useUnsavedChanges(scope, dirty, () => commitDraft());

  const onEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") commitDraft();
  };
  const leaving = (e: FocusEvent<HTMLElement>) => !e.currentTarget.contains(e.relatedTarget as Node | null);

  return (
    <div ref={scope}>
      <SettingsSection
        title="Identité"
        description="En-tête des CV, signatures des lettres et des messages, et début du Profil lu par les modèles. Chaque champ s'enregistre quand tu le quittes ; modifier l'Identité relance le scoring des offres ouvertes."
        actions={<StatusText label={statusLabel} error={status.state === "error"} />}
      >
        {IDENTITY_FIELDS.map((f) => {
          const id = `identity-${f.key}`;
          const error = errors[f.key] ?? null;
          return (
            <SettingRow
              key={f.key}
              label={f.label}
              htmlFor={id}
              description={"help" in f ? f.help : undefined}
              error={error}
            >
              <input
                id={id}
                type={f.type}
                className={fieldClass(Boolean(error))}
                placeholder={f.placeholder}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                value={draft[f.key]}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                onBlur={() => commitDraft()}
                onKeyDown={onEnter}
              />
            </SettingRow>
          );
        })}
        <SettingRow
          label="Langues"
          htmlFor="identity-languages"
          description="Une langue par ligne, avec le niveau."
          error={errors.languages ?? null}
        >
          <fieldset
            aria-label="Langues"
            className="m-0 min-w-0 border-0 p-0"
            onBlur={(e) => leaving(e) && commitDraft()}
          >
            <ListEditor
              id="identity-languages"
              items={draft.languages}
              onChange={(languages) => setDraft({ ...draft, languages })}
              addPlaceholder="Ajouter une langue : espagnol A2…"
            />
          </fieldset>
        </SettingRow>
      </SettingsSection>
    </div>
  );
}
