import { buildCv, cvTexts } from "@jobhunt/core/domain";
import { getIdentity, loadCvTranslations, loadProfileData } from "@jobhunt/core/profile";
import Link from "next/link";
import { translateCvAction } from "@/actions/profile";
import { ActionButton } from "@/components/action-button";
import { CvTranslationsForm } from "@/components/admin/cv-translations-form";
import { SettingsSection } from "@/components/admin/settings";
import { Badge, buttonClass } from "@/components/ui";

/** Le CV, construit à partir du Profil en français et en anglais, et les traductions figées de l'anglais. */
export default async function CvsPage() {
  const profile = loadProfileData().value;
  const identity = getIdentity();
  const translations = loadCvTranslations();
  const { missing } = buildCv(profile, identity, "en", translations.value);

  return (
    <div className="max-w-5xl space-y-8">
      <SettingsSection
        title="CV"
        description="Toujours à jour : il se construit à l'ouverture à partir du Profil, sans IA. Même Profil, même CV."
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="space-y-0.5">
            <span className="font-medium">Français</span>
            <p className="text-xs text-ink-3">Le texte du Profil, tel quel.</p>
          </div>
          <Link href="/profile/cv/fr" className={buttonClass.secondary}>
            Ouvrir pour imprimer
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-medium">Anglais</span>
              {missing.length > 0 ? (
                <Badge tone="warn">
                  {missing.length} texte{missing.length > 1 ? "s" : ""} sans traduction
                </Badge>
              ) : (
                <Badge tone="good">Entièrement traduit</Badge>
              )}
            </div>
            <p className="text-xs text-ink-3">
              Chaque texte passe par sa traduction figée ci-dessous ; un texte sans traduction reste en
              français.
            </p>
          </div>
          <div className="flex items-start gap-2">
            <Link href="/profile/cv/en" className={buttonClass.secondary}>
              Ouvrir pour imprimer
            </Link>
            {missing.length > 0 && (
              <ActionButton
                action={translateCvAction}
                variant="primary"
                pendingLabel="Traduction…"
                title="Appel au modèle outreach (quelques centimes). Les traductions existantes ne sont pas refaites."
              >
                Traduire {missing.length > 1 ? `les ${missing.length} textes manquants` : "le texte manquant"}
              </ActionButton>
            )}
          </div>
        </div>
      </SettingsSection>

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Traductions anglaises</h2>
          <p className="mt-0.5 max-w-[70ch] text-xs text-ink-3">
            Faites une fois (par l'IA ou à la main), puis figées : elles ne changent que si tu les modifies
            ici. Quand un texte du Profil change, sa traduction disparaît et le texte repasse en « manquant ».
          </p>
        </div>
        <CvTranslationsForm
          key={translations.hash}
          texts={cvTexts(profile, identity)}
          initial={translations.value}
          hash={translations.hash}
        />
      </section>
    </div>
  );
}
