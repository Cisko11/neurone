import Link from "next/link";
import { getSql } from "@/lib/db";
import { formatDateTime } from "@/components/ui";
import { ArrowUpRight } from "lucide-react";

export default async function AdminDashboard() {
  const sql = getSql();

  const [counts, topRows, recentRows] = await Promise.all([
    sql`
      select
        (select count(*) from public.questions)::int as questions,
        (select count(*) from public.questions where is_active)::int as active_questions,
        (select count(*) from public.categories)::int as categories,
        (select count(*) from public.levels)::int as levels,
        (select count(*) from public.reasoning_tests)::int as tests,
        (select count(*) from public.reasoning_exercises)::int as exercises,
        (select count(*) from public.profiles)::int as users,
        (select count(*) from public.game_attempts)::int as game_attempts,
        (select count(*) from public.test_attempts)::int as test_attempts,
        (select count(*) from public.daily_challenges)::int as daily`,
    sql`select user_id, username, display_name, total_points, levels_completed from public.leaderboard order by total_points desc limit 5`,
    sql`select id, username, display_name, role, total_points, created_at from public.profiles order by created_at desc limit 6`,
  ]);

  const c = counts[0] as Record<string, number>;
  const stats = [
    { label: "Questions", value: c.questions, sub: `${c.active_questions} actives`, href: "/admin/questions" },
    { label: "Catégories", value: c.categories, sub: "thèmes", href: "/admin/categories" },
    { label: "Niveaux", value: c.levels, sub: "parcours culture", href: "/admin/niveaux" },
    { label: "Tests de raisonnement", value: c.tests, sub: `${c.exercises} exercices`, href: "/admin/tests" },
    { label: "Utilisateurs", value: c.users, sub: "comptes inscrits", href: "/admin/utilisateurs" },
    { label: "Parties jouées", value: c.game_attempts + c.test_attempts, sub: `${c.game_attempts} quiz · ${c.test_attempts} tests`, href: "/classement" },
    { label: "Défis programmés", value: c.daily, sub: "défis quotidiens", href: "/admin/defis" },
  ];

  return (
    <div>
      <p className="label-mono text-ink-soft">Tableau de bord</p>
      <h1 className="mt-2 font-display text-4xl leading-tight">Vue d&apos;ensemble</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Tout le contenu de Neurone se pilote ici. Les modifications sont immédiatement visibles côté joueurs.
      </p>

      <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-ink bg-ink sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="group bg-surface px-5 py-5 transition-colors hover:bg-paper">
            <div className="flex items-start justify-between">
              <span className="label-mono text-ink-soft">{s.label}</span>
              <ArrowUpRight className="h-4 w-4 text-ink-soft transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
            <p className="mt-3 font-display text-4xl">{s.value}</p>
            <p className="mt-1 text-xs text-ink-soft">{s.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-2xl">Meilleurs joueurs</h2>
          <ol className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
            {topRows.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-soft">Aucun joueur.</li>}
            {topRows.map((p, i) => (
              <li key={p.user_id as string} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="w-6 font-mono text-xs text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 truncate font-medium">{(p.display_name as string) || (p.username as string)}</span>
                <span className="font-mono text-xs text-ink-soft">{p.levels_completed as number} niveau(x)</span>
                <span className="font-mono font-semibold">{p.total_points as number} pts</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-ink-soft">
            La gestion des points et des rôles se fait dans{" "}
            <Link href="/admin/utilisateurs" className="underline decoration-accent underline-offset-4">Utilisateurs</Link>.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl">Dernières inscriptions</h2>
          <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
            {recentRows.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-soft">Aucun compte.</li>}
            {recentRows.map((u) => (
              <li key={u.id as string} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="flex-1 truncate">
                  <span className="font-medium">{(u.display_name as string) || (u.username as string)}</span>
                  <span className="ml-2 text-xs text-ink-soft">@{u.username as string}</span>
                </span>
                {u.role === "admin" && <span className="rounded-full border border-accent/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">Admin</span>}
                <span className="font-mono text-xs text-ink-soft">{formatDateTime(u.created_at as string)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
