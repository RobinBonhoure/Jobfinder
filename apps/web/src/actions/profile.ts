"use server";

import { refilterOpenJobs } from "@jobhunt/core/applications";
import {
  type ActionResult,
  CriteriaDocument,
  CV_LANGUAGES,
  type Identity,
  IdentitySchema,
} from "@jobhunt/core/domain";
import { generateGeneralCv } from "@jobhunt/core/outreach";
import { saveCriteria, saveIdentity, saveProfileSource } from "@jobhunt/core/profile";
import { z } from "zod";
import { runAction } from "@/lib/action";

/** Empreinte du fichier tel que le formulaire l'a chargé (protection contre l'écrasement, ADR-009). */
const FileHash = z.string().regex(/^[0-9a-f]{64}$/, "Empreinte de fichier invalide : recharge la page");

/** Résultat d'un enregistrement de profile/ : message, et empreinte du fichier écrit pour l'enregistrement suivant. */
export type Saved = ActionResult<{ message: string; detail?: string; hash: string }>;

const RESCORE_NOTE = "Les offres ouvertes seront re-scorées à la prochaine fenêtre du worker.";

export async function saveIdentityAction(identity: Identity, hash: string): Promise<Saved> {
  return runAction(async () => ({
    hash: saveIdentity(IdentitySchema.parse(identity), FileHash.parse(hash)),
    message: "Identité enregistrée",
    detail: RESCORE_NOTE,
  }));
}

export async function saveProfileAction(text: string, hash: string): Promise<Saved> {
  return runAction(async () => ({
    hash: saveProfileSource(z.string().max(200_000, "Profil trop long").parse(text), FileHash.parse(hash)),
    message: "Profil publié",
    detail: RESCORE_NOTE,
  }));
}

export async function saveCriteriaAction(criteria: CriteriaDocument, hash: string): Promise<Saved> {
  return runAction(async () => {
    const newHash = saveCriteria(CriteriaDocument.parse(criteria), FileHash.parse(hash));
    const { rejected, rescued } = await refilterOpenJobs({ refreshAll: false });
    return { hash: newHash, message: "Critères enregistrés", detail: impactText(rejected, rescued) };
  });
}

/** « 3 offres écartées, 1 repêchée » : effet du nouveau filtrage sur les offres ouvertes. */
function impactText(rejected: number, rescued: number): string {
  const parts = [
    rejected > 0 && `${rejected} offre${rejected > 1 ? "s" : ""} écartée${rejected > 1 ? "s" : ""}`,
    rescued > 0 && `${rescued} offre${rescued > 1 ? "s" : ""} repêchée${rescued > 1 ? "s" : ""}`,
  ].filter(Boolean);
  return parts.length > 0 ? `${parts.join(", ")}.` : "Aucune offre ouverte ne change de statut.";
}

export async function generateGeneralCvAction(language: string): Promise<ActionResult<{ message: string }>> {
  return runAction(async () => {
    await generateGeneralCv(z.enum(CV_LANGUAGES).parse(language));
    return { message: "CV général généré" };
  });
}
