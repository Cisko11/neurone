import { getSql } from "@/lib/db";
import { getSessionProfile } from "@/lib/data";
import { EmptyState, SectionLabel } from "@/components/ui";
import { Trophy } from "lucide-react";

export const metadata = { title: "Classement" };

export default async function LeaderboardPage() {
  const sql = getSql();
  const session = await getSessionProfile();
  const rows = (await sql`
    select user_id, username, display_name, total_points, levels_completed, reasoning_attempts, reasoning_best
    from public.leaderboard
    order by total_points desc, levels_completed desc
    limit 100`) as {
    user_id: string;
    username: string;
    display_name: string | null;
    total_points: number;
    levels_completed: number;
    reasoning_attempts: number;
    reasoning_best: number | null;
  }[];

  const list = rows;
  const myRank = session ? list.findIndex((r) => r.user_id === session.userId) : -1;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionLabel index="Palmarès">Classement</SectionLabel>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">Les esprits les plus affûtés</h1>
          <p className="mt-3 max-w-xl text-ink-soft">
            Classement établi sur les points totaux : bonnes réponses, niveaux réussis et tests de raisonnement.
          </p>
        </div>
        {myRank >= 0 && (
          <div className="rounded-xl border border-ink px-5 py-3 text-right">
            <p className="label-mono text-ink-soft">Votre rang</p>
            <p className="mt-1 font-display text-3xl">#{myRank + 1}</p>
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="Classement vide">Les joueurs apparaîtront ici dès leurs premières parties.</EmptyState>
        </div>
      ) : (
        <div className="mt-10 overflow-x-auto rounded-xl border border-ink bg-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-ink">
                <th className="label-mono px-5 py-4 text-ink-soft">Rang</th>
                <th className="label-mono px-5 py-4 text-ink-soft">Joueur</th>
                <th className="label-mono px-5 py-4 text-right text-ink-soft">Points</th>
                <th className="label-mono px-5 py-4 text-right text-ink-soft">Niveaux</th>
                <th className="label-mono px-5 py-4 text-right text-ink-soft">Indice raisonnement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((r, i) => (
                <tr key={r.user_id} className={r.user_id === session?.userId ? "bg-accent/5" : undefined}>
                  <td className="px-5 py-3.5 font-mono">
                    {i === 0 ? <Trophy className="h-4 w-4 text-gold" /> : String(i + 1).padStart(2, "0")}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-semibold">{r.display_name || r.username}</span>
                    <span className="ml-2 text-xs text-ink-soft">@{r.username}</span>
                    {r.user_id === session?.userId && <span className="ml-2 text-xs font-semibold text-accent">· vous</span>}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-semibold">{r.total_points}</td>
                  <td className="px-5 py-3.5 text-right font-mono">{r.levels_completed}</td>
                  <td className="px-5 py-3.5 text-right font-mono">
                    {r.reasoning_best != null ? `${Number(r.reasoning_best).toFixed(0)}/100` : "—"}
                    <span className="ml-2 text-xs text-ink-soft">
                      {r.reasoning_attempts > 0 ? `(${r.reasoning_attempts})` : ""}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
