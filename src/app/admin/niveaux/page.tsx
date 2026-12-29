import { createClient } from "@/lib/supabase/server";
import { LevelForm } from "@/components/admin/forms";
import { ConfirmButton } from "@/components/buttons";
import { deleteLevel } from "@/lib/actions/admin";
import { Badge, EmptyState } from "@/components/ui";
import type { Level } from "@/lib/types";

export const metadata = { title: "Niveaux" };

export default async function AdminLevelsPage() {
  const supabase = await createClient();
  const [{ data: levelData }, { data: questionData }] = await Promise.all([
    supabase
      .from("levels")
      .select("id, name, description, difficulty, question_count, pass_score, points_reward, reward_label, required_level_id, sort_order, is_active")
      .order("sort_order")
      .order("created_at"),
    supabase.from("questions").select("level_id"),
  ]);
  const levels = (levelData ?? []) as Level[];
  const counts = new Map<string, number>();
  for (const q of questionData ?? []) counts.set(q.level_id, (counts.get(q.level_id) ?? 0) + 1);
  const levelNames = new Map(levels.map((l) => [l.id, l.name]));
  const baseOptions = levels.map((l) => ({ id: l.id, name: l.name }));

  return (
    <div>
      <p className="label-mono text-ink-soft">Contenu</p>
      <h1 className="mt-2 font-display text-4xl leading-tight">Niveaux</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Un niveau définit la difficulté, le nombre de questions tirées, le seuil de réussite, la récompense et la condition de déblocage.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <section className="rounded-xl border border-ink bg-surface p-6 lg:sticky lg:top-24 lg:self-start">
          <h2 className="font-display text-2xl">Nouveau niveau</h2>
          <div className="mt-4">
            <LevelForm levels={baseOptions} />
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl">Niveaux existants ({levels.length})</h2>
          {levels.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="Aucun niveau">Créez un premier niveau pour pouvoir ajouter des questions.</EmptyState>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {levels.map((lvl) => (
                <li key={lvl.id} className="rounded-xl border border-line bg-surface">
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5">
                      <span className="font-display text-2xl">{String(lvl.sort_order).padStart(2, "0")}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{lvl.name}</span>
                          {lvl.is_active ? <Badge tone="teal">Actif</Badge> : <Badge>Masqué</Badge>}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-ink-soft">
                          {counts.get(lvl.id) ?? 0} question(s) · {lvl.question_count} par partie · seuil {lvl.pass_score}% · +{lvl.points_reward} pts
                          {lvl.required_level_id ? ` · après « ${levelNames.get(lvl.required_level_id) ?? "?"} »` : " · ouvert"}
                        </span>
                      </span>
                      <span className="text-xs font-semibold text-ink-soft group-open:hidden">Modifier</span>
                      <span className="hidden text-xs font-semibold text-ink-soft group-open:inline">Fermer</span>
                    </summary>
                    <div className="border-t border-line p-4">
                      <LevelForm level={lvl} levels={baseOptions} />
                      <div className="mt-4 border-t border-line pt-4">
                        <ConfirmButton
                          action={deleteLevel}
                          label="Supprimer ce niveau"
                          confirmMessage="Supprimer ce niveau supprime aussi ses questions et efface la progression associée. Continuer ?"
                        >
                          <input type="hidden" name="id" value={lvl.id} />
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
    </div>
  );
}
