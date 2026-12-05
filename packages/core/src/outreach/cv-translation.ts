import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { DomainError } from "../domain/action-result";
import { buildCv } from "../domain/profile-data";
import { errorMessage } from "../logger";
import { getIdentity, loadCvTranslations, loadProfileData, saveCvTranslations } from "../profile";
import { getAnthropic, isTransientLlmError } from "../scoring/anthropic";
import { CV_TRANSLATION_PROMPT_VERSION, outreachModel, WRITING_REQUEST } from "../scoring/config";
import { loadPrompt, render } from "../scoring/prompt";

const Translations = z.object({ items: z.array(z.object({ id: z.number().int(), en: z.string() })) });

/**
 * Traduit une fois, par LLM, les textes du CV qui n'ont pas encore de traduction anglaise, et les ajoute aux
 * traductions figées (profile/cv-translations.en.json). Les traductions existantes ne sont jamais refaites.
 */
export async function translateMissingCvTexts(): Promise<{ translated: number }> {
  const file = loadCvTranslations();
  const { missing } = buildCv(loadProfileData().value, getIdentity(), "en", file.value);
  if (missing.length === 0) return { translated: 0 };

  const client = getAnthropic();
  if (!client) throw new DomainError("VALIDATION", "ANTHROPIC_API_KEY absente : traduction indisponible");
  const prompt = loadPrompt(CV_TRANSLATION_PROMPT_VERSION);
  const texts = missing.map((text, i) => `${i + 1}. ${text}`).join("\n");
  let items: z.infer<typeof Translations>["items"];
  try {
    const res = await client.messages.parse({
      model: outreachModel(),
      max_tokens: WRITING_REQUEST.max_tokens,
      system: prompt.system,
      messages: [{ role: "user", content: render(prompt.user, { texts }) }],
      output_config: { format: zodOutputFormat(Translations), effort: WRITING_REQUEST.effort },
    });
    const parsed = Translations.safeParse(res.parsed_output);
    if (!parsed.success) throw new DomainError("UPSTREAM", "Traduction inexploitable, réessaie");
    items = parsed.data.items;
  } catch (err) {
    if (err instanceof DomainError) throw err;
    throw new DomainError(
      isTransientLlmError(err) ? "UPSTREAM" : "INTERNAL",
      `Traduction impossible : ${errorMessage(err)}`,
    );
  }

  const next = { ...file.value };
  let translated = 0;
  for (const { id, en } of items) {
    const source = missing[id - 1];
    if (source !== undefined && en.trim()) {
      next[source] = en.trim();
      translated += 1;
    }
  }
  saveCvTranslations(next, file.hash);
  return { translated };
}
