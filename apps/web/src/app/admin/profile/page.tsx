import { loadProfileSource } from "@jobhunt/core/profile";
import { countRescorableOffers } from "@jobhunt/core/scoring";
import { ProfileEditor } from "@/components/profile-forms";

/** Le Profil (profile/cv.md) : source de vérité de tous les documents de candidature. */
export default async function ProfilePage() {
  const source = loadProfileSource();
  const rescoreCount = await countRescorableOffers();
  return <ProfileEditor initial={source.value} hash={source.hash} rescoreCount={rescoreCount} />;
}
