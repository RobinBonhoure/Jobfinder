import { loadIdentity } from "@jobhunt/core/profile";
import { IdentityForm } from "@/components/admin/identity-form";

export default function IdentityPage() {
  const identity = loadIdentity();
  return (
    <div className="max-w-4xl">
      <IdentityForm initial={identity.value} hash={identity.hash} />
    </div>
  );
}
