import { loadCriteriaDocument } from "@jobhunt/core/profile";
import { CriteriaForm } from "@/components/criteria-form";

/** Critères de filtrage (profile/criteria.json) : appliqués à chaque offre avant tout scoring. */
export default function CriteriaPage() {
  const criteria = loadCriteriaDocument();
  return <CriteriaForm initial={criteria.value} hash={criteria.hash} />;
}
