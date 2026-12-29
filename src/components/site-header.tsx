import Link from "next/link";
import { Logo } from "@/components/logo";
import { getSessionProfile } from "@/lib/data";
import { LogoutButton } from "@/components/buttons";

const LINKS = [
  { href: "/culture", label: "Culture générale" },
  { href: "/themes", label: "Thèmes" },
  { href: "/raisonnement", label: "Raisonnement" },
  { href: "/defi", label: "Défi du jour" },
  { href: "/classement", label: "Classement" },
];

export async function SiteHeader() {
  const session = await getSessionProfile();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link href="/" className="focus-ring rounded-sm" aria-label="Accueil Neurone">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Navigation principale">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-ink-soft transition-colors hover:text-ink focus-ring rounded-sm"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {session ? (
            <>
              {session.profile?.role === "admin" && (
                <Link
                  href="/admin"
                  className="hidden rounded-full border border-ink px-3 py-1 text-xs font-semibold uppercase tracking-wider hover:bg-ink hover:text-paper sm:inline-block focus-ring"
                >
                  Admin
                </Link>
              )}
              <Link
                href="/profil"
                className="hidden items-center gap-2 text-sm font-medium hover:text-accent sm:flex focus-ring rounded-sm"
              >
                <span className="font-mono text-xs text-ink-soft">{session.profile?.total_points ?? 0} pts</span>
                <span>{session.profile?.username ?? "Profil"}</span>
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/connexion" className="text-sm font-medium hover:text-accent focus-ring rounded-sm">
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-accent transition-colors focus-ring"
              >
                S&apos;inscrire
              </Link>
            </>
          )}
          <details className="relative md:hidden">
            <summary className="list-none cursor-pointer rounded-md border border-line px-2.5 py-1.5 text-sm" aria-label="Ouvrir le menu">
              ☰
            </summary>
            <div className="absolute right-0 mt-2 w-56 rounded-lg border border-line bg-surface p-2 shadow-lg">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="block rounded-md px-3 py-2 text-sm hover:bg-paper">
                  {l.label}
                </Link>
              ))}
              {session && (
                <Link href="/profil" className="block rounded-md px-3 py-2 text-sm hover:bg-paper">
                  Mon profil ({session.profile?.total_points ?? 0} pts)
                </Link>
              )}
              {session?.profile?.role === "admin" && (
                <Link href="/admin" className="block rounded-md px-3 py-2 text-sm font-semibold hover:bg-paper">
                  Administration
                </Link>
              )}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
