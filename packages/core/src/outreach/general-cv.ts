import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getDb } from "../db/client";
import { generalCvs } from "../db/schema";
import { DomainError } from "../domain/action-result";
import { type GeneralCv, GeneralCvSchema } from "../domain/cv";
import type { CvLanguage } from "../domain/enums";
import { errorMessage } from "../logger";
import { loadCv, profileHash } from "../profile";
import { getAnthropic, isTransientLlmError } from "../scoring/anthropic";
import { GENERAL_CV_PROMPT_VERSION, outreachModel, WRITING_REQUEST } from "../scoring/config";
import { loadPrompt, render } from "../scoring/prompt";

const LANGUAGE_NAME: Record<CvLanguage, string> = { fr: "français (fr)", en: "anglais (en)" };

/** Compose le CV général d'une langue à partir du Profil courant et le range en base (écrase le précédent). */
export async function generateGeneralCv(language: CvLanguage): Promise<GeneralCv> {
  const client = getAnthropic();
  if (!client) throw new DomainError("VALIDATION", "ANTHROPIC_API_KEY absente : génération indisponible");

  // Empreinte lue avec le texte envoyé : si le Profil change pendant l'appel, le CV sera signalé périmé.
  const cvText = loadCv();
  const hash = profileHash();
  const model = outreachModel();
  const prompt = loadPrompt(GENERAL_CV_PROMPT_VERSION);
  let cv: GeneralCv;
  try {
    const res = await client.messages.parse({
      model,
      max_tokens: WRITING_REQUEST.max_tokens,
      system: render(prompt.system, { CV: cvText }),
      messages: [{ role: "user", content: render(prompt.user, { language: LANGUAGE_NAME[language] }) }],
      output_config: { format: zodOutputFormat(GeneralCvSchema), effort: WRITING_REQUEST.effort },
    });
    const parsed = GeneralCvSchema.safeParse(res.parsed_output);
    if (!parsed.success) throw new DomainError("UPSTREAM", "CV inexploitable, réessaie");
    cv = { ...parsed.data, language };
  } catch (err) {
    if (err instanceof DomainError) throw err;
    throw new DomainError(
      isTransientLlmError(err) ? "UPSTREAM" : "INTERNAL",
      `Génération impossible : ${errorMessage(err)}`,
    );
  }

  const row = {
    content: cv,
    profileHash: hash,
    promptVersion: GENERAL_CV_PROMPT_VERSION,
    model,
    generatedAt: new Date(),
  };
  await getDb()
    .insert(generalCvs)
    .values({ language, ...row })
    .onConflictDoUpdate({ target: generalCvs.language, set: row });
  return cv;
}
