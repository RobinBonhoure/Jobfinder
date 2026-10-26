import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { logApplicationEvent } from "../applications/service";
import { getDb } from "../db/client";
import { applications } from "../db/schema";
import { DomainError } from "../domain/action-result";
import { errorMessage } from "../logger";
import { CANDIDATE, loadCv } from "../profile";
import { getAnthropic, isTransientLlmError } from "../scoring/anthropic";
import { COVER_LETTER_PROMPT_VERSION, outreachModel, WRITING_REQUEST } from "../scoring/config";
import { loadPrompt, render } from "../scoring/prompt";
import { ensureApplicationId, loadOfferForWriting } from "./offer";

const Letter = z.object({
  subject: z.string(),
  body: z.string(),
  talking_points: z.array(z.string()),
  gaps: z.array(z.string()),
});

export interface CoverLetterResult {
  applicationId: string;
  subject: string;
  body: string;
  talkingPoints: string[];
  gaps: string[];
}

/**
 * Rédige la lettre de motivation d'une offre et la range dans le brouillon de sa candidature
 * (créée au statut « à postuler » si elle n'existe pas encore). Relancer écrase le brouillon.
 */
export async function generateCoverLetter(clusterId: string, extra?: string): Promise<CoverLetterResult> {
  const client = getAnthropic();
  if (!client) throw new DomainError("VALIDATION", "ANTHROPIC_API_KEY absente : génération indisponible");
  const offer = await loadOfferForWriting(clusterId);

  const prompt = loadPrompt(COVER_LETTER_PROMPT_VERSION);
  let letter: z.infer<typeof Letter>;
  try {
    const res = await client.messages.parse({
      model: outreachModel(),
      max_tokens: WRITING_REQUEST.max_tokens,
      system: render(prompt.system, {
        CV: loadCv(),
        SIGNATURE: `${CANDIDATE.name} — ${CANDIDATE.website} — ${CANDIDATE.email}`,
      }),
      messages: [
        { role: "user", content: render(prompt.user, { ...offer, extra: extra?.trim() || "aucune" }) },
      ],
      output_config: { format: zodOutputFormat(Letter), effort: WRITING_REQUEST.effort },
    });
    const parsed = Letter.safeParse(res.parsed_output);
    if (!parsed.success) throw new DomainError("UPSTREAM", "Lettre inexploitable, réessaie");
    letter = parsed.data;
  } catch (err) {
    if (err instanceof DomainError) throw err;
    throw new DomainError(
      isTransientLlmError(err) ? "UPSTREAM" : "INTERNAL",
      `Génération impossible : ${errorMessage(err)}`,
    );
  }

  const applicationId = await ensureApplicationId(clusterId);
  const subject = letter.subject.trim();
  const body = letter.body.trim();
  await getDb()
    .update(applications)
    .set({ draftSubject: subject, draftBody: body })
    .where(eq(applications.id, applicationId));
  await logApplicationEvent(applicationId, { type: "note", note: "Lettre de motivation générée" });
  return { applicationId, subject, body, talkingPoints: letter.talking_points, gaps: letter.gaps };
}

/** Enregistre la lettre corrigée à la main. */
export async function saveCoverLetter(applicationId: string, subject: string, body: string): Promise<void> {
  const res = await getDb()
    .update(applications)
    .set({ draftSubject: subject, draftBody: body })
    .where(and(eq(applications.id, applicationId), eq(applications.kind, "job")))
    .returning({ id: applications.id });
  if (res.length === 0) throw new DomainError("NOT_FOUND", "Candidature inconnue");
}
