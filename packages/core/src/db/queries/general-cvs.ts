import { type GeneralCv, parseStoredGeneralCv } from "../../domain/cv";
import { CV_LANGUAGES, type CvLanguage } from "../../domain/enums";
import { profileHash } from "../../profile";
import { getDb } from "../client";
import { generalCvs } from "../schema";

export interface GeneralCvEntry {
  language: CvLanguage;
  content: GeneralCv;
  generatedAt: Date;
  model: string;
  /** Le Profil a changé depuis la génération. */
  stale: boolean;
}

/** CV généraux par langue (absent = jamais généré, ou d'un ancien format). */
export async function listGeneralCvs(): Promise<Record<CvLanguage, GeneralCvEntry | null>> {
  const rows = await getDb().select().from(generalCvs);
  const current = profileHash();
  const byLanguage = Object.fromEntries(CV_LANGUAGES.map((l) => [l, null])) as Record<
    CvLanguage,
    GeneralCvEntry | null
  >;
  for (const row of rows) {
    const content = parseStoredGeneralCv(row.content);
    if (!content) continue;
    byLanguage[row.language] = {
      language: row.language,
      content,
      generatedAt: row.generatedAt,
      model: row.model,
      stale: row.profileHash !== current,
    };
  }
  return byLanguage;
}
