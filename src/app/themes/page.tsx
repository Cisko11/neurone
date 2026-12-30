import Link from "next/link";
import { Play } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/data";
import { EmptyState, SectionLabel } from "@/components/ui";
import type { Category } from "@/lib/types";

export const metadata = { title: "Quiz par thème" };

export default async function ThemesPage() {
  const supabase = await createClient();
  const [session, { data: cats }, { data: questions }] = await Promise.all([
    getSessionProfile(),
    supabase
      .from("categories")
      .select("id, slug, name, description, icon, image_url, color, sort_order, is_active")
      .eq("is_active", true)
      .order("sort_order")
      .order("name"),
    supabase.from("questions").select("category_id").eq("is_active", true),
  ]);

  const counts = new Map<string, number>();
  for (const q of questions ?? []) {
    if (q.category_id) counts.set(q.category_id, (counts.get(q.category_id) ?? 0) + 1);
  }
  const list = ((cats ?? []) as Category[]).filter((c) => (counts.get(c.id) ?? 0) > 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionLabel index="Mode 03">Quiz de niche</SectionLabel>
      <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">Choisissez votre thème</h1>
      <p className="mt-4 max-w-2xl text-ink-soft">
        Football, animaux, Afrique, Sénégal, histoire, géographie, chimie… Dix questions par manche,
        20 secondes chacune. Chaque bonne réponse rapporte des points.
      </p>

      {list.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="Aucun thème disponible">
            Les thèmes apparaîtront ici dès que des questions leur seront associées dans
            l&apos;administration.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => {
            const count = Math.min(10, counts.get(c.id) ?? 0);
            return (
              <article
                key={c.id}
                className="group flex flex-col rounded-xl border border-line bg-surface p-6 transition-colors hover:border-ink"
              >
                <div className="flex items-start justify-between gap-4">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl"
                    style={{ backgroundColor: c.color + "22", color: c.color }}
                    aria-hidden="true"
                  >
                    {c.icon || c.name.slice(0, 1)}
                  </span>
                  <span className="font-mono text-xs text-ink-soft">{count} questions</span>
                </div>
                <h2 className="mt-4 font-display text-2xl">{c.name}</h2>
                {c.description && <p className="mt-2 flex-1 text-sm text-ink-soft">{c.description}</p>}
                <div className="mt-5 border-t border-line pt-4">
                  {session ? (
                    <Link
                      href={`/themes/${c.id}`}
                      className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-accent focus-ring"
                    >
                      <Play className="h-4 w-4" /> Jouer
                    </Link>
                  ) : (
                    <Link
                      href="/connexion?next=/themes"
                      className="inline-flex items-center gap-2 rounded-full border border-ink px-4 py-2 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper focus-ring"
                    >
                      Se connecter pour jouer
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
