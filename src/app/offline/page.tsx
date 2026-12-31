import Link from "next/link";
import { SectionLabel } from "@/components/ui";

export const metadata = { title: "Hors connexion" };

export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-start px-4 py-20 sm:px-6 sm:py-28">
      <SectionLabel index="Hors connexion">Neurone</SectionLabel>
      <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">
        Pas de réseau pour le moment.
      </h1>
      <p className="mt-4 text-ink-soft">
        Les quiz ont besoin d&apos;une connexion pour charger les questions et enregistrer ton score.
        Vérifie ton réseau, puis réessaie.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-accent"
      >
        Réessayer
      </Link>
    </div>
  );
}
