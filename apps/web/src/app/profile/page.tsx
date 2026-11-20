import { listGeneralCvs } from "@jobhunt/core/db";
import { CV_LANGUAGES, cvLanguageLabel } from "@jobhunt/core/domain";
import { loadIdentity, loadProfileSource } from "@jobhunt/core/profile";
import { countRescorableOffers } from "@jobhunt/core/scoring";
import Link from "next/link";
import { generateGeneralCvAction } from "@/actions/profile";
import { ActionButton } from "@/components/action-button";
import { IdentityForm, ProfileEditor } from "@/components/profile-forms";
import { Badge, buttonClass, Card, Page, PageHeader } from "@/components/ui";
import { ago } from "@/lib/format";

/** Le Profil (identity.json + cv.md), modifiable ici ou dans l'éditeur, et les CV généraux qui en sont tirés. */
export default async function ProfilePage() {
  const identity = loadIdentity();
  const source = loadProfileSource();
  const [cvs, rescoreCount] = await Promise.all([listGeneralCvs(), countRescorableOffers()]);

  return (
    <Page>
      <PageHeader
        title="Profil"
        subtitle="Source de vérité de tous les documents de candidature (profile/identity.json et profile/cv.md)."
      />

      <Card title="CV généraux">
        <ul className="divide-y divide-line">
          {CV_LANGUAGES.map((language) => {
            const entry = cvs[language];
            const label = cvLanguageLabel[language];
            return (
              <li key={language} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-20 font-semibold">{label}</span>
                  {entry ? (
                    <span className="text-xs text-ink-3" title={entry.generatedAt.toISOString()}>
                      Généré {ago(entry.generatedAt)} · {entry.model}
                    </span>
                  ) : (
                    <span className="text-xs text-ink-3">Pas encore généré</span>
                  )}
                  {entry?.stale && <Badge tone="warn">Profil modifié depuis la génération</Badge>}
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
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Identité">
        <p className="mb-3 text-xs text-ink-3">
          En-tête des CV, signatures des lettres et des messages, et début du Profil lu par les modèles.
        </p>
        <IdentityForm initial={identity.value} hash={identity.hash} rescoreCount={rescoreCount} />
      </Card>

      <Card title="Profil · profile/cv.md">
        <p className="mb-3 text-xs text-ink-3">
          Markdown libre. Les modèles ne connaissent que ce qui est écrit ici : niveaux de preuve et consignes
          compris.
        </p>
        <ProfileEditor initial={source.value} hash={source.hash} rescoreCount={rescoreCount} />
      </Card>
    </Page>
  );
}
