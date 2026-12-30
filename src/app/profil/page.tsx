import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/data";
import { Form } from "@/components/form";
import { updateProfile } from "@/lib/actions/profile";
import { Field, Input, SectionLabel, formatDate, formatDateTime } from "@/components/ui";

export const metadata = { title: "Mon profil" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const session = await getSessionProfile();
  if (!session) redirect("/connexion?next=/profil");

  const levelIds = new Set<string>();

  const [{ data: progress }, { data: attempts }, { data: testAttempts }, levelsRes] = await Promise.all([
    supabase.from("level_progress").select("level_id, passed, best_score_percent, attempts").eq("user_id", session.userId),
    supabase
      .from("game_attempts")
      .select("id, kind, level_id, category_id, challenge_id, score_points, score_percent, correct_count, total_count, created_at")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("test_attempts")
      .select("id, test_id, score_points, max_points, performance_index, correct_count, total_count, created_at")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.from("levels").select("id, name"),
  ]);

  const levelNames = new Map<string, string>();
  for (const l of levelsRes.data ?? []) levelNames.set(l.id, l.name);

  const passed = (progress ?? []).filter((p) => p.passed);
  const tests = (testAttempts ?? []) as { id: string; test_id: string | null; score_points: number; max_points: number; performance_index: number; correct_count: number; total_count: number; created_at: string }[];
  const bestIndex = tests.reduce((m, t) => Math.max(m, Number(t.performance_index)), 0);
  const games = (attempts ?? []) as { id: string; kind: string; level_id: string | null; category_id: string | null; challenge_id: string | null; score_points: number; score_percent: number; correct_count: number; total_count: number; created_at: string }[];

  const history = [
    ...games.map((g) => ({
      key: "g-" + g.id,
      href: `/resultats/${g.kind === "daily" ? "defi" : g.kind === "category" ? "theme" : "niveau"}/${g.id}`,
      title: g.kind === "daily" ? "Défi du jour" : g.kind === "category" ? "Quiz par thème" : levelNames.get(g.level_id ?? "") ?? "Niveau",
      score: `${g.score_percent}%`,
      detail: `${g.correct_count}/${g.total_count} · +${g.score_points} pts`,
      date: g.created_at,
    })),
    ...tests.map((t) => ({
      key: "t-" + t.id,
      href: `/resultats/test/${t.id}`,
      title: "Test de raisonnement",
      score: `${Number(t.performance_index).toFixed(0)}/100`,
      detail: `${t.correct_count}/${t.total_count} · ${t.score_points}/${t.max_points} pts`,
      date: t.created_at,
    })),
  ]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 10);

  void levelIds;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionLabel index="Carnet">Mon profil</SectionLabel>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">
            {session.profile?.display_name || session.profile?.username}
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            @{session.profile?.username} · inscrit le {session.profile ? formatDate(session.profile.created_at) : "—"}
            {session.email ? ` · ${session.email}` : ""}
          </p>
        </div>
      </div>

      <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ink bg-ink sm:grid-cols-4">
        {[
          { label: "Points totaux", value: session.profile?.total_points ?? 0 },
          { label: "Niveaux réussis", value: passed.length },
          { label: "Parties jouées", value: games.length + tests.length },
          { label: "Indice raisonnement", value: tests.length ? `${bestIndex.toFixed(0)}/100` : "—" },
        ].map((s) => (
          <div key={s.label} className="bg-surface px-5 py-5">
            <dt className="label-mono text-ink-soft">{s.label}</dt>
            <dd className="mt-2 font-display text-3xl">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <section>
          <h2 className="font-display text-2xl">Réglages du profil</h2>
          <div className="mt-5 rounded-xl border border-line bg-surface p-6">
            <Form action={updateProfile} submitLabel="Enregistrer" size="sm">
              <Field label="Pseudo">
                <Input name="username" defaultValue={session.profile?.username ?? ""} required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" />
              </Field>
              <Field label="Nom affiché">
                <Input name="display_name" defaultValue={session.profile?.display_name ?? ""} maxLength={40} />
              </Field>
            </Form>
          </div>

          <h2 className="mt-10 font-display text-2xl">Progression</h2>
          <div className="mt-5 space-y-2.5">
            {(progress ?? []).length === 0 && (
              <p className="text-sm text-ink-soft">
                Aucun niveau joué.{" "}
                <Link href="/culture" className="font-semibold text-ink underline decoration-accent underline-offset-4">
                  Commencer le parcours
                </Link>
              </p>
            )}
            {(progress ?? []).map((p) => (
              <div key={p.level_id} className="flex items-center justify-between rounded-lg border border-line bg-surface px-4 py-3 text-sm">
                <span className="font-medium">{levelNames.get(p.level_id) ?? "Niveau"}</span>
                <span className="font-mono text-xs text-ink-soft">
                  {p.best_score_percent}% · {p.attempts} essai(s) · {p.passed ? "réussi" : "en cours"}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl">Dernières parties</h2>
          {history.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-line px-5 py-8 text-center text-sm text-ink-soft">
              Vos parties apparaîtront ici.
            </p>
          ) : (
            <ol className="mt-5 divide-y divide-line rounded-xl border border-line bg-surface">
              {history.map((h) => (
                <li key={h.key}>
                  <Link href={h.href} className="flex items-center gap-4 px-4 py-3.5 hover:bg-paper/60 transition-colors">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{h.title}</p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        {formatDateTime(h.date)} · {h.detail}
                      </p>
                    </div>
                    <span className="font-display text-2xl">{h.score}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
