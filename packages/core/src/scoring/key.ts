import { and, type Column, eq, type SQL } from "drizzle-orm";
import { llmScores } from "../db/schema";
import { profileHash } from "../profile";
import { PROMPT_VERSION, scoringModel } from "./config";

/** Clé de cache d'un score : un changement de prompt, de modèle ou de Profil fait re-scorer. */
export function currentScoreKey() {
  return { promptVersion: PROMPT_VERSION, model: scoringModel(), profileHash: profileHash() };
}

/** Condition « ce score est celui de la clé courante » pour une annonce (colonne ou valeur). */
export function isCurrentScore(contentHash: Column | string): SQL | undefined {
  const key = currentScoreKey();
  return and(
    eq(llmScores.contentHash, contentHash),
    eq(llmScores.promptVersion, key.promptVersion),
    eq(llmScores.model, key.model),
    eq(llmScores.profileHash, key.profileHash),
  );
}
