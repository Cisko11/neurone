import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/components/ui";
import { ArrowUpRight } from "lucide-react";

export default async function AdminDashboard() {
  const supabase = await createClient();

  const count = async (table: string, activeCol?: string) => {
    let q = supabase.from(table).select("*", { count: "exact", head: true });
    if (activeCol) q = q.eq(activeCol, true);
    const { count: c } = await q;
    return c ?? 0;
  };

  const [
    questions,
    activeQuestions,
    categories,
    levels,
    tests,
    exercises,
    users,
    gameAttempts,
    testAttempts,
    daily,
    topProfiles,
    recentUsers,
  ] = await Promise.all([
    count("questions"),
    count("questions", "is_active"),
    count("categories"),
    count("levels"),
    count("reasoning_tests"),
    count("reasoning_exercises"),
    count("profiles"),
    count("game_attempts"),
    count("test_attempts"),
    count("daily_challenges"),
    supabase.from("leaderboard").select("user_id, username, display_name, total_points, levels_completed").order("total_points", { ascending: false }).limit(5),
    supabase.from("profiles").select("id, username, display_name, role, total_points, created_at").order("created_at", { ascending: false }).limit(6),
  ]);

  const stats = [
    { label: "Questions", value: questions, sub: `${activeQuestions} actives`, href: "/admin/questions" },
    { label: "Catégories", value: categories, sub: "thèmes", href: "/admin/categories" },
    { label: "Niveaux", value: levels, sub: "parcours culture", href: "/admin/niveaux" },
    { label: "Tests de raisonnement", value: tests, sub: `${exercises} exercices`, href: "/admin/tests" },
    { label: "Utilisateurs", value: users, sub: "comptes inscrits", href: "/admin/utilisateurs" },
    { label: "Parties jouées", value: gameAttempts + testAttempts, sub: `${gameAttempts} quiz · ${testAttempts} tests`, href: "/classement" },
    { label: "Défis programmés", value: daily, sub: "défis quotidiens", href: "/admin/defis" },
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
            {(topProfiles.data ?? []).length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-soft">Aucun joueur.</li>}
            {(topProfiles.data ?? []).map((p, i) => (
              <li key={p.user_id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="w-6 font-mono text-xs text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 truncate font-medium">{p.display_name || p.username}</span>
                <span className="font-mono text-xs text-ink-soft">{p.levels_completed} niveau(x)</span>
                <span className="font-mono font-semibold">{p.total_points} pts</span>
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
            {(recentUsers.data ?? []).length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-soft">Aucun compte.</li>}
            {(recentUsers.data ?? []).map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="flex-1 truncate">
                  <span className="font-medium">{u.display_name || u.username}</span>
                  <span className="ml-2 text-xs text-ink-soft">@{u.username}</span>
                </span>
                {u.role === "admin" && <span className="rounded-full border border-accent/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">Admin</span>}
                <span className="font-mono text-xs text-ink-soft">{formatDateTime(u.created_at)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
