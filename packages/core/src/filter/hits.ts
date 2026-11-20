import { and, gt, sql } from "drizzle-orm";
import { getDb } from "../db/client";
import { jobs } from "../db/schema";
import { type CriteriaEntry, compileEntry, entryError } from "../domain/criteria";
import {
  CRITERIA_MATCH_FIELDS,
  type CriteriaListField,
  criteriaListInfo,
  type FilterCriteria,
} from "../domain/profile";
import { fold } from "../domain/text";
import { normalizeCompanyName } from "../normalize/text";

export interface CriteriaHits {
  /** Nombre d'offres examinées (vues pendant la période). */
  total: number;
  days: number;
  /** Pour chaque liste, le nombre d'offres où chaque élément est trouvé (même ordre que la liste). */
  counts: Record<CriteriaListField, number[]>;
}

/**
 * Combien d'offres récentes chaque élément des Critères trouve, sur le texte que le filtre lui applique.
 * Sert à repérer un élément qui ne sert jamais, ou qui écarte beaucoup. Un élément invalide compte 0.
 */
export async function criteriaHits(criteria: FilterCriteria, days = 30): Promise<CriteriaHits> {
  const rows = await getDb()
    .select({
      title: jobs.title,
      descriptionText: jobs.descriptionText,
      locationRaw: jobs.locationRaw,
      companyName: jobs.companyNameRaw,
    })
    .from(jobs)
    .where(and(gt(jobs.firstSeenAt, sql`now() - make_interval(days => ${days})`)));
  const texts = rows.map((r) => {
    const title = fold(r.title);
    const body = fold(r.descriptionText);
    return { title, body, titleAndBody: `${title}\n${body}`, location: fold(r.locationRaw ?? "") };
  });
  const count = (entry: CriteriaEntry, target: keyof (typeof texts)[number]) => {
    if (entryError(entry) !== null) return 0;
    const test = compileEntry(entry);
    return texts.filter((t) => test(t[target])).length;
  };
  const counts = {} as Record<CriteriaListField, number[]>;
  for (const field of CRITERIA_MATCH_FIELDS) {
    const target = criteriaListInfo[field].target ?? "title";
    counts[field] = criteria[field].map((entry) => count(entry, target));
  }
  const companies = rows.map((r) => normalizeCompanyName(r.companyName ?? ""));
  counts.companyExclusions = criteria.companyExclusions.map((name) => {
    const norm = normalizeCompanyName(name);
    return companies.filter((c) => c === norm).length;
  });
  return { total: rows.length, days, counts };
}
