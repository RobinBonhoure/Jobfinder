import { AdminTabs } from "@/components/admin/admin-tabs";
import { Toaster } from "@/components/admin/toaster";

/** Admin : édition du Profil (Identité comprise), CV généraux et Critères de filtrage. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Toaster>
      <div className="mx-auto max-w-7xl space-y-6 px-8 pt-6 pb-10">
        <header className="space-y-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
            <p className="mt-1 text-ink-2">
              Ce que l'outil sait de toi et ce que tu cherches : fichiers de <code>profile/</code>, versionnés
              par git.
            </p>
          </div>
          <AdminTabs />
        </header>
        {children}
      </div>
    </Toaster>
  );
}
