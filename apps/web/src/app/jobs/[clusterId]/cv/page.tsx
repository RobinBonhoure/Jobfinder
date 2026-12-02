import { getClusterDetail } from "@jobhunt/core/db";
import { parseStoredTailoredCv } from "@jobhunt/core/domain";
import { getIdentity, loadCvPhoto } from "@jobhunt/core/profile";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CvSheet } from "@/components/cv-sheet";
import { PageFitWarning } from "@/components/page-fit-warning";
import { PrintButton } from "@/components/print-button";
import { EmptyState } from "@/components/ui";

/** CV ciblé d'une offre, mis en page sur une feuille A4 modifiable avant impression. */
export default async function TailoredCvPage({ params }: PageProps<"/jobs/[clusterId]/cv">) {
  const { clusterId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(clusterId)) notFound();
  const detail = await getClusterDetail(clusterId);
  if (!detail?.canonical) notFound();
  const cv = parseStoredTailoredCv(detail.application?.tailoredCv);
  const job = detail.canonical.job;

  return (
    <div className="space-y-4 px-8 py-5 print:p-0">
      <div className="mx-auto flex max-w-[210mm] items-center justify-between gap-4 print:hidden">
        <Link href={`/jobs/${clusterId}`} className="text-xs text-ink-3 hover:text-ink hover:underline">
          ← {job.title}
        </Link>
        {cv && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-ink-3">
              Clique sur le texte pour le retoucher (non enregistré).
            </span>
            <PageFitWarning />
            <PrintButton />
          </div>
        )}
      </div>
      {cv ? (
        <CvSheet cv={cv} identity={getIdentity()} photo={loadCvPhoto()} />
      ) : (
        <EmptyState title="Aucun CV ciblé pour cette offre">
          Génère-le depuis la fiche de l'offre (section « CV ciblé »).
        </EmptyState>
      )}
    </div>
  );
}
