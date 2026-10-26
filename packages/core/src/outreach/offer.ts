import { eq } from "drizzle-orm";
import { createApplicationForCluster } from "../applications/service";
import { getDb } from "../db/client";
import { applications, jobClusters, jobs, llmScores } from "../db/schema";
import { DomainError } from "../domain/action-result";
import { contractLabel, remotePolicyLabel } from "../domain/labels";
import { isCurrentScore } from "../scoring/key";

/** Le prompt ne voit qu'un extrait : au-delà, l'annonce répète les mêmes éléments. */
const MAX_DESCRIPTION_CHARS = 12_000;

/**
 * Variables d'offre communes aux prompts de rédaction (lettre, CV ciblé), lues sur l'annonce
 * canonique du cluster et sur l'accroche de son score courant.
 */
export async function loadOfferForWriting(clusterId: string): Promise<Record<string, string>> {
  const [row] = await getDb()
    .select({
      title: jobs.title,
      company: jobs.companyNameRaw,
      location: jobs.locationRaw,
      description: jobs.descriptionText,
      remotePolicy: jobs.remotePolicy,
      contractType: jobs.contractType,
      salaryRaw: jobs.salaryRaw,
      hook: llmScores.hook,
    })
    .from(jobClusters)
    .innerJoin(jobs, eq(jobs.id, jobClusters.canonicalJobId))
    .leftJoin(llmScores, isCurrentScore(jobs.contentHash))
    .where(eq(jobClusters.id, clusterId));
  if (!row) throw new DomainError("NOT_FOUND", "Offre inconnue");
  if (row.description.trim().length < 200)
    throw new DomainError("VALIDATION", "Description trop courte pour écrire un document honnête");
  return {
    title: row.title,
    company: row.company ?? "entreprise non nommée dans l'annonce",
    location: row.location ?? "non précisé",
    remote_policy: remotePolicyLabel[row.remotePolicy],
    contract_type: contractLabel[row.contractType],
    salary: row.salaryRaw ?? "non communiqué",
    hook: row.hook ?? "(aucun, appuie-toi sur le texte de l'offre)",
    description: row.description.slice(0, MAX_DESCRIPTION_CHARS),
  };
}

/** Candidature de l'offre, créée au statut « à postuler » si elle n'existe pas encore. */
export async function ensureApplicationId(clusterId: string): Promise<string> {
  const [existing] = await getDb()
    .select({ id: applications.id })
    .from(applications)
    .where(eq(applications.clusterId, clusterId));
  return existing?.id ?? (await createApplicationForCluster(clusterId, "to_apply")).id;
}
