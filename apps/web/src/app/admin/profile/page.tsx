import { loadIdentity, loadProfileSource } from "@jobhunt/core/profile";
import { countRescorableOffers } from "@jobhunt/core/scoring";
import { ProfileEditor } from "@/components/admin/profile-editor";

/** Le Profil (profile/cv.md) : source de vérité de tous les documents de candidature. */
export default async function ProfilePage() {
  const source = loadProfileSource();
  const identity = loadIdentity();
  const rescoreCount = await countRescorableOffers();
  return (
    <ProfileEditor
      initial={source.value}
      hash={source.hash}
      identity={identity.value}
      rescoreCount={rescoreCount}
    />
  );
}
