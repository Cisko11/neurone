import Link from "next/link";
import { notFound } from "next/navigation";
import { getSql } from "@/lib/db";
import { ExerciseForm } from "@/components/admin/forms";
import { ConfirmButton } from "@/components/buttons";
import { deleteExercise } from "@/lib/actions/admin";
import { Badge, EmptyState } from "@/components/ui";
import type { ReasoningExercise } from "@/lib/types";

export const metadata = { title: "Exercices du test" };

type AdminOption = { exercise_id: string; label: string; is_correct: boolean; sort_order: number };

export default async function AdminTestExercisesPage({ params }: PageProps<"/admin/tests/[id]">) {
  const { id } = await params;
  const sql = getSql();
  const [testRows, exerciseRows] = await Promise.all([
    sql`select id, title, duration_seconds, difficulty, is_active from public.reasoning_tests where id = ${id}::uuid limit 1`,
    sql`select id, test_id, prompt, explanation, image_url, points, sort_order from public.reasoning_exercises where test_id = ${id}::uuid order by sort_order, created_at`,
  ]);
  const test = testRows[0] as
    | { id: string; title: string; duration_seconds: number; difficulty: number; is_active: boolean }
    | undefined;
  if (!test) notFound();
  const exercises = exerciseRows as unknown as ReasoningExercise[];

  const optData = exercises.length
    ? ((await sql`
        select exercise_id, label, is_correct, sort_order
        from public.reasoning_options
        where exercise_id = any(${exercises.map((e) => e.id)}::uuid[])
        order by sort_order`) as unknown as AdminOption[])
    : [];

  const optionsByExercise = new Map<string, { label: string; is_correct: boolean }[]>();
  for (const o of optData) {
    const list = optionsByExercise.get(o.exercise_id) ?? [];
    list.push({ label: o.label, is_correct: o.is_correct });
    optionsByExercise.set(o.exercise_id, list);
  }

  const maxPoints = exercises.reduce((s, e) => s + e.points, 0);

  return (
    <div>
      <Link href="/admin/tests" className="text-sm text-ink-soft hover:text-ink">← Retour aux tests</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-mono text-ink-soft">Exercices</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">{test.title}</h1>
          <p className="mt-2 text-sm text-ink-soft">
            {exercises.length} exercice(s) · {maxPoints} points au total · {Math.round(test.duration_seconds / 60)} min
          </p>
        </div>
        <Badge tone={test.is_active ? "teal" : "neutral"}>{test.is_active ? "Test actif" : "Test masqué"}</Badge>
      </div>

      <section className="mt-8 rounded-xl border border-ink bg-surface p-6">
        <h2 className="font-display text-2xl">Ajouter un exercice</h2>
        <div className="mt-4">
          <ExerciseForm testId={test.id} />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl">Exercices ({exercises.length})</h2>
        {exercises.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="Aucun exercice">Ajoutez un premier exercice avec le formulaire ci-dessus.</EmptyState>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {exercises.map((ex, i) => (
              <li key={ex.id} className="rounded-xl border border-line bg-surface">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3.5">
                    <span className="font-mono text-xs text-ink-soft pt-1">{String(i + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 font-medium">{ex.prompt}</span>
                      <span className="mt-0.5 block text-xs text-ink-soft">
                        {ex.points} pts · ordre {ex.sort_order} · {optionsByExercise.get(ex.id)?.length ?? 0} propositions
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-ink-soft group-open:hidden">Modifier</span>
                    <span className="hidden text-xs font-semibold text-ink-soft group-open:inline">Fermer</span>
                  </summary>
                  <div className="border-t border-line p-4">
                    <ExerciseForm testId={test.id} exercise={ex} options={optionsByExercise.get(ex.id)} />
                    <div className="mt-4 border-t border-line pt-4">
                      <ConfirmButton
                        action={deleteExercise}
                        label="Supprimer cet exercice"
                        confirmMessage="Supprimer cet exercice et ses propositions ?"
                      >
                        <input type="hidden" name="id" value={ex.id} />
                        <input type="hidden" name="test_id" value={test.id} />
                      </ConfirmButton>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
