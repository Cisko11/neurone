import Link from "next/link";
import { Lock, Check, Play } from "lucide-react";
import { getSql } from "@/lib/db";
import { getContent, getSessionProfile } from "@/lib/data";
import { Badge, ButtonLink, Difficulty, EmptyState, SectionLabel } from "@/components/ui";
import type { Level } from "@/lib/types";

export const metadata = { title: "Culture générale" };

export default async function CulturePage() {
  const sql = getSql();
  const [content, session] = await Promise.all([getContent(), getSessionProfile()]);
  const levels = await sql`
    select id, name, description, difficulty, question_count, pass_score, points_reward, reward_label, required_level_id, sort_order, is_active
    from public.levels where is_active order by sort_order, created_at`;

  const list = levels as unknown as Level[];

  const progressMap = new Map<string, { best_score_percent: number; attempts: number; passed: boolean }>();
  if (session) {
    const progress = await sql`
      select level_id, best_score_percent, attempts, passed from public.level_progress
      where user_id = ${session.userId}::uuid`;
    for (const p of progress)
      progressMap.set(p.level_id as string, {
        best_score_percent: p.best_score_percent as number,
        attempts: p.attempts as number,
        passed: p.passed as boolean,
      });
  }

  const isUnlocked = (lvl: Level) => !lvl.required_level_id || progressMap.get(lvl.required_level_id)?.passed === true;
  const passedCount = list.filter((l) => progressMap.get(l.id)?.passed).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <SectionLabel index="Parcours">Mode 01</SectionLabel>
          <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{content["culture.title"]}</h1>
          <p className="mt-4 max-w-xl text-ink-soft">{content["culture.subtitle"]}</p>
        </div>
        {session && (
          <div className="rounded-xl border border-ink px-5 py-4 text-right">
            <p className="label-mono text-ink-soft">Niveaux réussis</p>
            <p className="mt-1 font-display text-3xl">
              {passedCount}
              <span className="text-ink-soft text-xl"> / {list.length}</span>
            </p>
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="Aucun niveau publié">
            Les niveaux apparaîtront ici dès qu&apos;ils seront créés dans l&apos;administration.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-10 space-y-4">
          {list.map((lvl, i) => {
            const progress = progressMap.get(lvl.id);
            const unlocked = isUnlocked(lvl);
            const passed = progress?.passed === true;
            const prerequisite = lvl.required_level_id ? list.find((l) => l.id === lvl.required_level_id) : null;

            return (
              <article
                key={lvl.id}
                className={`relative grid gap-6 rounded-xl border p-6 sm:p-7 md:grid-cols-[auto_1fr_auto] md:items-center ${
                  unlocked ? "border-line bg-surface" : "border-dashed border-line bg-transparent"
                }`}
              >
                <div className="flex items-center gap-4 md:flex-col md:items-start md:gap-2">
                  <span className="font-display text-5xl leading-none text-ink">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="flex flex-wrap gap-2 md:mt-1">
                    {passed ? (
                      <Badge tone="teal"><Check className="h-3 w-3" /> Réussi</Badge>
                    ) : !unlocked ? (
                      <Badge><Lock className="h-3 w-3" /> Verrouillé</Badge>
                    ) : (
                      <Badge tone="accent">À jouer</Badge>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-display text-2xl">{lvl.name}</h2>
                    <Difficulty value={lvl.difficulty} />
                  </div>
                  {lvl.description && <p className="mt-2 max-w-2xl text-sm text-ink-soft">{lvl.description}</p>}
                  <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-ink-soft">
                    <span>{lvl.question_count} questions</span>
                    <span>Réussite à {lvl.pass_score}%</span>
                    <span>+{lvl.points_reward} pts {lvl.reward_label ? `· ${lvl.reward_label}` : ""}</span>
                  </div>
                  {!unlocked && (
                    <p className="mt-3 text-sm text-ink-soft">
                      Condition : réussir le niveau{" "}
                      <span className="font-semibold text-ink">{prerequisite?.name ?? "précédent"}</span>.
                    </p>
                  )}
                  {progress && (
                    <p className="mt-3 text-sm">
                      Meilleur score : <span className="font-semibold">{progress.best_score_percent}%</span>
                      <span className="text-ink-soft"> · {progress.attempts} tentative(s)</span>
                    </p>
                  )}
                </div>

                <div className="flex md:justify-end">
                  {!session ? (
                    <ButtonLink href={`/connexion?next=/culture`} variant={unlocked ? "primary" : "secondary"} size="sm">
                      Se connecter pour jouer
                    </ButtonLink>
                  ) : !unlocked ? (
                    <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
                      <Lock className="h-4 w-4" /> Débloqué après le niveau précédent
                    </span>
                  ) : (
                    <Link
                      href={`/jouer/${lvl.id}`}
                      className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-accent transition-colors focus-ring"
                    >
                      <Play className="h-4 w-4" /> {passed ? "Rejouer" : "Commencer"}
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
