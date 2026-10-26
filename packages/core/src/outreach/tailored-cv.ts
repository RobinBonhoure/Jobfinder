import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { eq } from "drizzle-orm";
import { logApplicationEvent } from "../applications/service";
import { getDb } from "../db/client";
import { applications } from "../db/schema";
import { DomainError } from "../domain/action-result";
import { type TailoredCv, TailoredCvSchema } from "../domain/tailored-cv";
import { errorMessage } from "../logger";
import { loadCv } from "../profile";
import { getAnthropic, isTransientLlmError } from "../scoring/anthropic";
import { outreachModel, TAILORED_CV_PROMPT_VERSION, WRITING_REQUEST } from "../scoring/config";
import { loadPrompt, render } from "../scoring/prompt";
import { ensureApplicationId, loadOfferForWriting } from "./offer";

export interface TailoredCvResult {
  applicationId: string;
  cv: TailoredCv;
}

/**
 * Compose le CV ciblé d'une offre à partir du Profil et le range sur sa candidature
 * (créée au statut « à postuler » si elle n'existe pas encore). Relancer écrase le précédent.
 */
export async function generateTailoredCv(clusterId: string, extra?: string): Promise<TailoredCvResult> {
  const client = getAnthropic();
  if (!client) throw new DomainError("VALIDATION", "ANTHROPIC_API_KEY absente : génération indisponible");
  const offer = await loadOfferForWriting(clusterId);

  const prompt = loadPrompt(TAILORED_CV_PROMPT_VERSION);
  let cv: TailoredCv;
  try {
    const res = await client.messages.parse({
      model: outreachModel(),
      max_tokens: WRITING_REQUEST.max_tokens,
      system: render(prompt.system, { CV: loadCv() }),
      messages: [
        { role: "user", content: render(prompt.user, { ...offer, extra: extra?.trim() || "aucune" }) },
      ],
      output_config: { format: zodOutputFormat(TailoredCvSchema), effort: WRITING_REQUEST.effort },
    });
    const parsed = TailoredCvSchema.safeParse(res.parsed_output);
    if (!parsed.success) throw new DomainError("UPSTREAM", "CV inexploitable, réessaie");
    cv = parsed.data;
  } catch (err) {
    if (err instanceof DomainError) throw err;
    throw new DomainError(
      isTransientLlmError(err) ? "UPSTREAM" : "INTERNAL",
      `Génération impossible : ${errorMessage(err)}`,
    );
  }

  const applicationId = await ensureApplicationId(clusterId);
  await getDb().update(applications).set({ tailoredCv: cv }).where(eq(applications.id, applicationId));
  await logApplicationEvent(applicationId, { type: "note", note: "CV ciblé généré" });
  return { applicationId, cv };
}
