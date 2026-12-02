import { listGeneralCvs } from "@jobhunt/core/db";
import { CV_LANGUAGES, cvLanguageLabel } from "@jobhunt/core/domain";
import Link from "next/link";
import { generateGeneralCvAction } from "@/actions/profile";
import { ActionButton } from "@/components/action-button";
import { SettingsSection } from "@/components/admin/settings";
import { Badge, buttonClass } from "@/components/ui";
import { ago } from "@/lib/format";

/** CV généraux : produits à partir du Profil, régénérés à la demande quand il change. */
export default async function GeneralCvsPage() {
  const cvs = await listGeneralCvs();
  return (
    <div className="max-w-4xl">
      <SettingsSection
        title="CV généraux"
        description="Un CV de deux pages au plus par langue, rédigé à partir du Profil sans offre précise. Il ne se modifie pas ici : on corrige le Profil, puis on régénère."
      >
        {CV_LANGUAGES.map((language) => {
          const entry = cvs[language];
          const label = cvLanguageLabel[language];
          return (
            <div key={language} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{label}</span>
                  {entry?.stale && <Badge tone="warn">Profil modifié depuis la génération</Badge>}
                </div>
                <p className="text-xs text-ink-3" title={entry?.generatedAt.toISOString()}>
                  {entry ? `Généré ${ago(entry.generatedAt)} · ${entry.model}` : "Pas encore généré"}
                </p>
              </div>
              <div className="flex items-start gap-2">
                {entry && (
                  <Link href={`/profile/cv/${language}`} className={buttonClass.secondary}>
                    Ouvrir pour impression
                  </Link>
                )}
                <ActionButton
                  action={generateGeneralCvAction.bind(null, language)}
                  variant={entry?.stale || !entry ? "primary" : "secondary"}
                  confirm={entry ? `Remplacer le CV général (${label.toLowerCase()}) ?` : undefined}
                  pendingLabel="Composition…"
                  title="Appel au modèle outreach (quelques centimes)"
                >
                  {entry ? "Régénérer" : "Générer"}
                </ActionButton>
              </div>
            </div>
          );
        })}
      </SettingsSection>
    </div>
  );
}
