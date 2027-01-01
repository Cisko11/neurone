import { getSql } from "@/lib/db";
import { ChallengeForm } from "@/components/admin/forms";
import { ConfirmButton } from "@/components/buttons";
import { deleteChallenge } from "@/lib/actions/admin";
import { Badge, EmptyState } from "@/components/ui";
import type { DailyChallenge } from "@/lib/types";

export const metadata = { title: "Défis quotidiens" };

export default async function AdminChallengesPage() {
  const sql = getSql();
  const [challengeData, levels, categories] = await Promise.all([
    sql`select id, day, title, description, level_id, category_id, question_count, points_reward, is_active from public.daily_challenges order by day desc`,
    sql`select id, name from public.levels order by sort_order`,
    sql`select id, name from public.categories order by sort_order`,
  ]);
  const challenges = (challengeData as unknown as (Omit<DailyChallenge, "day"> & { day: string | Date })[]).map((c) => ({
    ...c,
    day: typeof c.day === "string" ? c.day.slice(0, 10) : c.day.toISOString().slice(0, 10),
  }));
  const levelNames = new Map(levels.map((l) => [l.id as string, l.name as string]));
  const catNames = new Map(categories.map((c) => [c.id as string, c.name as string]));
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const levelOptions = levels as unknown as { id: string; name: string }[];
  const categoryOptions = categories as unknown as { id: string; name: string }[];

  return (
    <div>
      <p className="label-mono text-ink-soft">Contenu</p>
      <h1 className="mt-2 font-display text-4xl leading-tight">Défis quotidiens</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Programmez un défi par date. Les questions sont tirées au hasard parmi les questions actives du niveau et de la catégorie choisis.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <section className="rounded-xl border border-ink bg-surface p-6 lg:sticky lg:top-24 lg:self-start">
          <h2 className="font-display text-2xl">Programmer un défi</h2>
          <div className="mt-4">
            <ChallengeForm levels={levelOptions} categories={categoryOptions} defaultDay={today} />
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl">Défis ({challenges.length})</h2>
          {challenges.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="Aucun défi programmé">Créez un défi pour aujourd&apos;hui ou une date à venir.</EmptyState>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {challenges.map((c) => (
                <li key={c.id} className="rounded-xl border border-line bg-surface">
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5">
                      <span className="w-24 shrink-0 font-mono text-xs text-ink-soft">{c.day}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-semibold">{c.title}</span>
                          {c.day === today && <Badge tone="accent">Aujourd&apos;hui</Badge>}
                          {c.is_active ? <Badge tone="teal">Actif</Badge> : <Badge>Inactif</Badge>}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-ink-soft">
                          {c.question_count} questions · +{c.points_reward} pts · {c.level_id ? levelNames.get(c.level_id) ?? "niveau" : "tous niveaux"}
                          {" · "}
                          {c.category_id ? catNames.get(c.category_id) ?? "catégorie" : "toutes catégories"}
                        </span>
                      </span>
                      <span className="text-xs font-semibold text-ink-soft group-open:hidden">Modifier</span>
                      <span className="hidden text-xs font-semibold text-ink-soft group-open:inline">Fermer</span>
                    </summary>
                    <div className="border-t border-line p-4">
                      <ChallengeForm challenge={c} levels={levelOptions} categories={categoryOptions} />
                      <div className="mt-4 border-t border-line pt-4">
                        <ConfirmButton
                          action={deleteChallenge}
                          label="Supprimer ce défi"
                          confirmMessage="Supprimer ce défi ? Les parties déjà jouées restent dans l'historique."
                        >
                          <input type="hidden" name="id" value={c.id} />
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
