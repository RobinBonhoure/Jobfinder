import { listGeneralCvs } from "@jobhunt/core/db";
import { CV_LANGUAGES, type CvLanguage, cvLanguageLabel } from "@jobhunt/core/domain";
import { getIdentity, loadCvPhoto } from "@jobhunt/core/profile";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CvSheet } from "@/components/cv-sheet";
import { PageFitWarning } from "@/components/page-fit-warning";
import { PrintButton } from "@/components/print-button";
import { Badge, EmptyState } from "@/components/ui";

const isCvLanguage = (v: string): v is CvLanguage => (CV_LANGUAGES as readonly string[]).includes(v);

/** CV général d'une langue, sur une feuille A4 modifiable avant impression. */
export default async function GeneralCvPage({ params }: PageProps<"/profile/cv/[language]">) {
  const { language } = await params;
  if (!isCvLanguage(language)) notFound();
  const entry = (await listGeneralCvs())[language];

  return (
    <div className="space-y-4 px-8 py-5 print:p-0">
      <div className="mx-auto flex max-w-[210mm] items-center justify-between gap-4 print:hidden">
        <Link href="/admin/cvs" className="text-xs text-ink-3 hover:text-ink hover:underline">
          ← Admin · CV général ({cvLanguageLabel[language].toLowerCase()})
        </Link>
        {entry && (
          <div className="flex items-center gap-3">
            {entry.stale && (
              <Badge tone="warn" title="Régénère-le depuis l'onglet CV généraux">
                Profil modifié depuis la génération
              </Badge>
            )}
            <span className="text-xs text-ink-3">
              Clique sur le texte pour le retoucher (non enregistré).
            </span>
            <PageFitWarning />
            <PrintButton />
          </div>
        )}
      </div>
      {entry ? (
        <CvSheet cv={entry.content} identity={getIdentity()} photo={loadCvPhoto()} />
      ) : (
        <EmptyState title="Pas encore de CV général dans cette langue">
          Génère-le depuis l'onglet <Link href="/admin/cvs">CV généraux</Link>.
        </EmptyState>
      )}
    </div>
  );
}
