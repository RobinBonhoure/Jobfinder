import { buildCv, CV_LANGUAGES, type CvLanguage, cvLanguageLabel } from "@jobhunt/core/domain";
import { getIdentity, loadCvPhoto, loadCvTranslations, loadProfileData } from "@jobhunt/core/profile";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CvSheet } from "@/components/cv-sheet";
import { CvSheetEditor } from "@/components/cv-sheet-editor";
import { PageFitWarning } from "@/components/page-fit-warning";
import { PrintButton } from "@/components/print-button";
import { Badge } from "@/components/ui";

const isCvLanguage = (v: string): v is CvLanguage => (CV_LANGUAGES as readonly string[]).includes(v);

/** CV d'une langue, construit à l'affichage à partir du Profil (toujours à jour), sur une feuille A4. */
export default async function CvPage({ params }: PageProps<"/profile/cv/[language]">) {
  const { language } = await params;
  if (!isCvLanguage(language)) notFound();
  const { cv, missing } = buildCv(
    loadProfileData().value,
    getIdentity(),
    language,
    language === "en" ? loadCvTranslations().value : {},
  );

  return (
    <div className="space-y-4 px-8 py-5 print:p-0">
      <div className="mx-auto flex max-w-[210mm] items-center justify-between gap-4 print:hidden">
        <Link href="/admin/profile" className="text-xs text-ink-3 hover:text-ink hover:underline">
          ← Modifier le Profil · CV ({cvLanguageLabel[language].toLowerCase()})
        </Link>
        <div className="flex items-center gap-3">
          {missing.length > 0 && (
            <Link href="/admin/cvs">
              <Badge tone="warn" title="Ces textes restent en français : traduis-les depuis l'onglet CV">
                {missing.length} texte{missing.length > 1 ? "s" : ""} sans traduction
              </Badge>
            </Link>
          )}
          <span
            className="text-xs text-ink-3"
            title="Les dates et les liens se modifient dans le Profil. Entrée valide, Échap annule."
          >
            {language === "fr"
              ? "Clique un texte pour le corriger : il s'enregistre dans le Profil."
              : "Clique un texte pour corriger sa traduction : elle s'enregistre."}
          </span>
          <PageFitWarning />
          <PrintButton />
        </div>
      </div>
      <CvSheetEditor language={language}>
        <CvSheet cv={cv} identity={getIdentity()} photo={loadCvPhoto()} />
      </CvSheetEditor>
    </div>
  );
}
