"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Menu, X } from "lucide-react";
import { NAV_LINKS, isNavActive } from "@/lib/nav";
import { InstallButton } from "@/components/pwa";

export function DesktopNav() {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-0.5 md:flex" aria-label="Navigation principale">
      {NAV_LINKS.map((l) => {
        const active = isNavActive(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            title={l.title}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "rounded-full px-3 py-1.5 text-sm font-medium transition-colors focus-ring",
              active ? "bg-ink text-paper" : "text-ink-soft hover:bg-surface hover:text-ink",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav({
  signedIn,
  isAdmin,
  username,
  points,
}: {
  signedIn: boolean;
  isAdmin: boolean;
  username: string | null;
  points: number;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="relative md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink"
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={open}
      >
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>
      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-30 cursor-default bg-ink/20"
            aria-label="Fermer le menu"
            tabIndex={-1}
            onClick={() => setOpen(false)}
          />
          <nav
            className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-ink bg-surface p-2 shadow-lg"
            aria-label="Navigation mobile"
          >
            {NAV_LINKS.map((l) => {
              const active = isNavActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    active ? "bg-ink text-paper" : "text-ink hover:bg-paper",
                  )}
                >
                  {l.title}
                </Link>
              );
            })}
            <div className="my-2 border-t border-line" />
            {signedIn ? (
              <>
                <Link
                  href="/profil"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-paper"
                >
                  <span>Mon profil</span>
                  <span className="font-mono text-xs text-ink-soft">{points} pts</span>
                </Link>
                {username && (
                  <p className="px-3 pb-1.5 font-mono text-[11px] text-ink-soft">@{username}</p>
                )}
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-accent hover:bg-paper"
                  >
                    Administration
                  </Link>
                )}
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 p-1">
                <Link
                  href="/connexion"
                  onClick={() => setOpen(false)}
                  className="rounded-full border border-ink px-3 py-2 text-center text-sm font-semibold"
                >
                  Connexion
                </Link>
                <Link
                  href="/inscription"
                  onClick={() => setOpen(false)}
                  className="rounded-full bg-ink px-3 py-2 text-center text-sm font-semibold text-paper"
                >
                  S&apos;inscrire
                </Link>
              </div>
            )}
            <div className="mt-2 border-t border-line px-1 pt-3 pb-1">
              <InstallButton variant="menu" />
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
