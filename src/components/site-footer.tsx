import Link from "next/link";
import { getContent } from "@/lib/data";
import { Logo } from "@/components/logo";
import { InstallButton } from "@/components/pwa";

export async function SiteFooter() {
  const content = await getContent();
  return (
    <footer className="mt-20 border-t border-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-ink-soft">
            {content["footer.tagline"] || "Un terrain d'entraînement pour l'esprit."}
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
          <Link href="/culture" className="hover:text-ink">Culture générale</Link>
          <Link href="/themes" className="hover:text-ink">Thèmes</Link>
          <Link href="/raisonnement" className="hover:text-ink">Raisonnement</Link>
          <Link href="/qi" className="hover:text-ink">Test de QI</Link>
          <Link href="/defi" className="hover:text-ink">Défi du jour</Link>
          <Link href="/classement" className="hover:text-ink">Classement</Link>
          <Link href="/profil" className="hover:text-ink">Profil</Link>
        </div>
        <InstallButton />
      </div>
      <div className="border-t border-line">
        <p className="safe-bottom mx-auto max-w-6xl px-4 py-4 font-mono text-[11px] uppercase tracking-widest text-ink-soft sm:px-6">
          Neurone — {new Date().getFullYear()} — Pensée claire, culture large.
        </p>
      </div>
    </footer>
  );
}
