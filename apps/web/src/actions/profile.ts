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

type Saved = ActionResult<{ message: string }>;

const RESCORE_NOTE = "les offres ouvertes seront re-scorées à la prochaine fenêtre du worker";

export async function saveIdentityAction(identity: Identity, hash: string): Promise<Saved> {
  return runAction(async () => {
    saveIdentity(IdentitySchema.parse(identity), FileHash.parse(hash));
    return { message: `Identité enregistrée : ${RESCORE_NOTE}.` };
  });
}

export async function saveProfileAction(text: string, hash: string): Promise<Saved> {
  return runAction(async () => {
    saveProfileSource(z.string().max(200_000, "Profil trop long").parse(text), FileHash.parse(hash));
    return { message: `Profil enregistré : ${RESCORE_NOTE}.` };
  });
}

export async function saveCriteriaAction(criteria: CriteriaDocument, hash: string): Promise<Saved> {
  return runAction(async () => {
    saveCriteria(CriteriaDocument.parse(criteria), FileHash.parse(hash));
    const { changed } = await refilterOpenJobs();
    return { message: `Critères enregistrés : ${changed} offre(s) ont changé de statut.` };
  });
}

export async function generateGeneralCvAction(language: string): Promise<Saved> {
  return runAction(async () => {
    await generateGeneralCv(z.enum(CV_LANGUAGES).parse(language));
    return { message: "CV général généré" };
  });
}
