import Link from "next/link";
import { Clock, Play } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getContent, getSessionProfile } from "@/lib/data";
import { Badge, Difficulty, EmptyState, SectionLabel, formatDuration } from "@/components/ui";
import type { ReasoningTest } from "@/lib/types";

export const metadata = { title: "Raisonnement" };

export default async function ReasoningPage() {
  const supabase = await createClient();
  const [content, session] = await Promise.all([getContent(), getSessionProfile()]);

  const { data: tests } = await supabase
    .from("reasoning_tests")
    .select("id, title, description, difficulty, duration_seconds, image_url, sort_order, is_active")
    .eq("is_active", true)
    .neq("score_mode", "iq")
    .order("sort_order")
    .order("created_at");
  const list = (tests ?? []) as ReasoningTest[];

  const [exerciseCounts, bestMap] = await Promise.all([
    supabase.from("reasoning_exercises").select("test_id"),
    session
      ? supabase
          .from("test_attempts")
          .select("test_id, performance_index, created_at")
          .eq("user_id", session.userId)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { test_id: string | null; performance_index: number }[] }),
  ]);

  const counts = new Map<string, number>();
  for (const e of exerciseCounts.data ?? []) counts.set(e.test_id, (counts.get(e.test_id) ?? 0) + 1);

  const best = new Map<string, { best: number; attempts: number }>();
  for (const a of bestMap.data ?? []) {
    if (!a.test_id) continue;
    const cur = best.get(a.test_id) ?? { best: 0, attempts: 0 };
    cur.best = Math.max(cur.best, Number(a.performance_index));
    cur.attempts += 1;
    best.set(a.test_id, cur);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionLabel index="Mode 02">Raisonnement</SectionLabel>
      <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{content["reasoning.title"]}</h1>
      <p className="mt-4 max-w-2xl text-ink-soft">{content["reasoning.subtitle"]}</p>

      <div className="mt-6 grid max-w-xl grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line text-center">
        <div className="bg-surface px-3 py-3">
          <p className="font-display text-2xl">0–100</p>
          <p className="label-mono mt-1 text-ink-soft">Indice</p>
        </div>
        <div className="bg-surface px-3 py-3">
          <p className="font-display text-2xl">10 pts</p>
          <p className="label-mono mt-1 text-ink-soft">Par exercice</p>
        </div>
        <div className="bg-surface px-3 py-3">
          <p className="font-display text-2xl">Chrono</p>
          <p className="label-mono mt-1 text-ink-soft">Par série</p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="Aucun test publié">Les séries de raisonnement apparaîtront ici.</EmptyState>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {list.map((t, i) => {
            const b = best.get(t.id);
            return (
              <article key={t.id} className="flex flex-col rounded-xl border border-ink bg-surface p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="label-mono text-ink-soft">Série {String(i + 1).padStart(2, "0")}</span>
                  <Difficulty value={t.difficulty} />
                </div>
                <h2 className="mt-4 font-display text-2xl leading-snug">{t.title}</h2>
                {t.description && <p className="mt-2 text-sm text-ink-soft">{t.description}</p>}

                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> {formatDuration(t.duration_seconds)}
                  </span>
                  <span>{counts.get(t.id) ?? 0} exercices</span>
                </div>

                {b && (
                  <div className="mt-5 flex items-center gap-3 rounded-lg border border-line bg-paper/50 px-4 py-3">
                    <span className="label-mono text-ink-soft">Meilleur indice</span>
                    <span className="font-display text-2xl">{b.best.toFixed(0)}<span className="text-sm text-ink-soft">/100</span></span>
                    <span className="ml-auto text-xs text-ink-soft">{b.attempts} tentative(s)</span>
                  </div>
                )}

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-5">
                  <Badge tone={b ? "teal" : "accent"}>{b ? `${b.best.toFixed(0)} / 100` : "Non tenté"}</Badge>
                  {session ? (
                    <Link
                      href={`/tests/${t.id}`}
                      className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-accent transition-colors focus-ring"
                    >
                      <Play className="h-4 w-4" /> {b ? "Refaire" : "Commencer"}
                    </Link>
                  ) : (
                    <Link
                      href="/connexion?next=/raisonnement"
                      className="inline-flex items-center gap-2 rounded-full border border-ink px-4 py-2 text-sm font-semibold hover:bg-ink hover:text-paper transition-colors focus-ring"
                    >
                      Se connecter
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
