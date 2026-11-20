import type { ReactNode } from "react";

// Mise en page des réglages de l'admin, sur le modèle de Linear : un groupe par sujet, une ligne par réglage,
// libellé et explication à gauche, contrôle à droite.

export function SettingsSection({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {description && <p className="mt-0.5 max-w-[70ch] text-xs text-ink-3">{description}</p>}
        </div>
        {actions}
      </header>
      <div className="divide-y divide-line rounded-lg border border-line bg-surface">{children}</div>
    </section>
  );
}

export function SettingRow({
  label,
  htmlFor,
  description,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  description?: ReactNode;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-x-8 gap-y-2 px-5 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="min-w-0">
        <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
          {label}
        </label>
        {description && <p className="mt-0.5 text-xs text-ink-3">{description}</p>}
      </div>
      <div className="min-w-0">
        {children}
        {error && (
          <p id={htmlFor ? `${htmlFor}-error` : undefined} className="mt-1 text-xs text-bad">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

/** Indicateur discret d'enregistrement automatique (« Enregistré il y a 3 s »). */
export function StatusText({ label, error }: { label: string | null; error?: boolean }) {
  if (!label) return null;
  return (
    <span role="status" className={`text-xs ${error ? "text-bad" : "text-ink-3"}`}>
      {label}
    </span>
  );
}
