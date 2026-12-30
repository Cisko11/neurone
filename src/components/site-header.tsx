import Link from "next/link";
import { Logo } from "@/components/logo";
import { getSessionProfile } from "@/lib/data";
import { LogoutButton } from "@/components/buttons";
import { DesktopNav, MobileNav } from "@/components/nav";

export async function SiteHeader() {
  const session = await getSessionProfile();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link href="/" className="focus-ring rounded-sm" aria-label="Accueil Neurone">
          <Logo />
        </Link>

        <DesktopNav />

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
          <MobileNav
            signedIn={Boolean(session)}
            isAdmin={session?.profile?.role === "admin"}
            username={session?.profile?.username ?? null}
            points={session?.profile?.total_points ?? 0}
          />
        </div>
      </div>
    </header>
  );
}
