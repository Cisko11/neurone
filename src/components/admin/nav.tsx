"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const ITEMS = [
  { href: "/admin", label: "Vue d'ensemble", exact: true },
  { href: "/admin/questions", label: "Questions" },
  { href: "/admin/categories", label: "Catégories" },
  { href: "/admin/niveaux", label: "Niveaux" },
  { href: "/admin/tests", label: "Raisonnement" },
  { href: "/admin/defis", label: "Défis quotidiens" },
  { href: "/admin/utilisateurs", label: "Utilisateurs" },
  { href: "/admin/contenu", label: "Textes & paramètres" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-line pb-2 md:flex-col md:border-b-0 md:border-l md:pb-0 md:pl-3" aria-label="Navigation administration">
      {ITEMS.map((item) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={clsx(
              "whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors focus-ring",
              active ? "bg-ink text-paper font-semibold" : "text-ink-soft hover:bg-surface hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
