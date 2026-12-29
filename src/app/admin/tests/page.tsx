import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { TestForm } from "@/components/admin/forms";
import { ConfirmButton } from "@/components/buttons";
import { deleteTest } from "@/lib/actions/admin";
import { Badge, EmptyState, formatDuration } from "@/components/ui";
import type { ReasoningTest } from "@/lib/types";

export const metadata = { title: "Tests de raisonnement" };

export default async function AdminTestsPage() {
  const supabase = await createClient();
  const [{ data: testData }, { data: exData }] = await Promise.all([
    supabase
      .from("reasoning_tests")
      .select("id, title, description, difficulty, duration_seconds, image_url, sort_order, is_active")
      .order("sort_order")
      .order("created_at"),
    supabase.from("reasoning_exercises").select("test_id, points"),
  ]);
  const tests = (testData ?? []) as ReasoningTest[];
  const counts = new Map<string, { n: number; points: number }>();
  for (const e of exData ?? []) {
    const cur = counts.get(e.test_id) ?? { n: 0, points: 0 };
    cur.n += 1;
    cur.points += e.points;
    counts.set(e.test_id, cur);
  }

  return (
    <div>
      <p className="label-mono text-ink-soft">Contenu</p>
      <h1 className="mt-2 font-display text-4xl leading-tight">Tests de raisonnement</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Créez des séries chronométrées, réglez leur difficulté et leur durée, puis gérez leurs exercices.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <section className="rounded-xl border border-ink bg-surface p-6 lg:sticky lg:top-24 lg:self-start">
          <h2 className="font-display text-2xl">Nouveau test</h2>
          <div className="mt-4">
            <TestForm />
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl">Tests existants ({tests.length})</h2>
          {tests.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="Aucun test">Créez une première série de raisonnement.</EmptyState>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {tests.map((t) => {
                const info = counts.get(t.id) ?? { n: 0, points: 0 };
                return (
                  <li key={t.id} className="rounded-xl border border-line bg-surface">
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5">
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{t.title}</span>
                            {t.is_active ? <Badge tone="teal">Actif</Badge> : <Badge>Masqué</Badge>}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-ink-soft">
                            {info.n} exercice(s) · {info.points} pts max · durée {formatDuration(t.duration_seconds)} · difficulté {t.difficulty}/5
                          </span>
                        </span>
                        <span className="text-xs font-semibold text-ink-soft group-open:hidden">Modifier</span>
                        <span className="hidden text-xs font-semibold text-ink-soft group-open:inline">Fermer</span>
                      </summary>
                      <div className="border-t border-line p-4">
                        <TestForm test={t} />
                        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                          <Link
                            href={`/admin/tests/${t.id}`}
                            className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-accent transition-colors"
                          >
                            Gérer les exercices ({info.n})
                          </Link>
                          <ConfirmButton
                            action={deleteTest}
                            label="Supprimer ce test"
                            confirmMessage="Supprimer ce test supprime tous ses exercices. Continuer ?"
                          >
                            <input type="hidden" name="id" value={t.id} />
                          </ConfirmButton>
                        </div>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
