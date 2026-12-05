import { getIdentity, loadCvPhoto, loadProfileData } from "@jobhunt/core/profile";
import { countRescorableOffers } from "@jobhunt/core/scoring";
import { ProfileEditor } from "@/components/admin/profile-editor";

/** Le Profil (profile/profile.json) : source du CV et de tout ce que lit l'IA. */
export default async function ProfilePage() {
  const profile = loadProfileData();
  const rescoreCount = await countRescorableOffers();
  return (
    <ProfileEditor
      initial={profile.value}
      hash={profile.hash}
      identity={getIdentity()}
      photo={loadCvPhoto()}
      rescoreCount={rescoreCount}
    />
  );
}
