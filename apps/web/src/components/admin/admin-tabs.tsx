"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/profile", label: "Profil" },
  { href: "/admin/cvs", label: "CV et traduction" },
  { href: "/admin/identity", label: "Identité" },
  { href: "/admin/criteria", label: "Critères" },
] as const;

/** Onglets de l'admin : une route par onglet, pour que le lien et le bouton « précédent » marchent. */
export function AdminTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Sections de l'admin" className="flex gap-1 border-b border-line">
      {TABS.map((t) => {
        const active = pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              active ? "border-accent text-ink" : "border-transparent text-ink-3 hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
