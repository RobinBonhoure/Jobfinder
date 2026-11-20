import { criteriaHits } from "@jobhunt/core/filter";
import { loadCriteriaDocument } from "@jobhunt/core/profile";
import { CriteriaForm } from "@/components/admin/criteria-form";

/** Critères de filtrage (profile/criteria.json) : appliqués à chaque offre avant tout scoring. */
export default async function CriteriaPage() {
  const criteria = loadCriteriaDocument();
  const hits = await criteriaHits(criteria.value);
  return <CriteriaForm initial={criteria.value} hash={criteria.hash} hits={hits} />;
}
