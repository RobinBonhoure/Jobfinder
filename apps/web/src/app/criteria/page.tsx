import { loadCriteriaDocument } from "@jobhunt/core/profile";
import { CriteriaForm } from "@/components/criteria-form";
import { Page, PageHeader } from "@/components/ui";

/** Critères de filtrage (profile/criteria.json) : appliqués à chaque offre avant tout scoring. */
export default function CriteriaPage() {
  const criteria = loadCriteriaDocument();
  return (
    <Page wide>
      <PageHeader
        title="Critères de filtrage"
        subtitle="Règles du filtre déterministe, appliquées à chaque offre avant le scoring (profile/criteria.json). Motifs : expressions régulières sur le texte en minuscules, sans accents."
      />
      <CriteriaForm initial={criteria.value} hash={criteria.hash} />
    </Page>
  );
}
