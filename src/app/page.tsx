import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getContent, getSessionProfile } from "@/lib/data";
import { ButtonLink, Difficulty, SectionLabel } from "@/components/ui";
import { ArrowUpRight, Trophy, Zap } from "lucide-react";

export default async function HomePage() {
  const supabase = await createClient();
  const [content, session] = await Promise.all([getContent(), getSessionProfile()]);

  const [{ data: levels }, { data: tests }, { data: daily }, { data: top }, { data: cats }] = await Promise.all([
    supabase
      .from("levels")
      .select("id, name, description, difficulty, question_count, required_level_id, pass_score, points_reward")
      .eq("is_active", true)
      .order("sort_order"),
    supabase.from("reasoning_tests").select("id, title, duration_seconds, difficulty").eq("is_active", true).neq("score_mode", "iq").order("sort_order").limit(2),
    supabase
      .from("daily_challenges")
      .select("id, title, description, question_count, points_reward")
      .eq("is_active", true)
      .eq("day", new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }))
      .maybeSingle(),
    supabase.from("leaderboard").select("user_id, username, display_name, total_points, levels_completed, reasoning_best").order("total_points", { ascending: false }).limit(5),
    supabase.from("categories").select("id, name, icon").eq("is_active", true).order("sort_order"),
  ]);

  const firstLevel = levels?.[0];

  return (
    <>
      {/* HERO */}
      <section className="border-b border-ink">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-14 pb-16 sm:px-6 md:grid-cols-[1.15fr_0.85fr] md:pt-20 md:pb-24">
          <div>
            <p className="label-mono flex items-center gap-2 text-accent">
              <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-accent" />
              {content["home.eyebrow"]}
            </p>
            <h1 className="mt-5 font-display text-[2.6rem] leading-[1.03] tracking-tight sm:text-6xl">
              {content["home.title"]}
            </h1>
            <p className="mt-6 max-w-lg text-base text-ink-soft sm:text-lg">{content["home.subtitle"]}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/culture">{content["home.cta_primary"]}</ButtonLink>
              <ButtonLink href="/raisonnement" variant="secondary">
                {content["home.cta_secondary"]}
              </ButtonLink>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6">
              <div>
                <dt className="label-mono text-ink-soft">Niveaux</dt>
                <dd className="mt-1 font-display text-3xl">{levels?.length ?? 0}</dd>
              </div>
              <div>
                <dt className="label-mono text-ink-soft">Tests</dt>
                <dd className="mt-1 font-display text-3xl">{tests?.length ?? 0}</dd>
              </div>
              <div>
                <dt className="label-mono text-ink-soft">Votre score</dt>
                <dd className="mt-1 font-display text-3xl">{session?.profile?.total_points ?? "—"}</dd>
              </div>
            </dl>
          </div>

          {/* Visuel réseau */}
          <div className="relative hidden md:block" aria-hidden="true">
            <div className="grid-paper relative overflow-hidden rounded-2xl border border-line bg-surface p-6">
              <svg viewBox="0 0 360 360" className="h-auto w-full">
                <g stroke="#14181c" strokeWidth="1" opacity="0.55">
                  <line x1="60" y1="250" x2="150" y2="180" />
                  <line x1="150" y1="180" x2="250" y2="210" />
                  <line x1="150" y1="180" x2="190" y2="80" />
                  <line x1="190" y1="80" x2="290" y2="110" />
                  <line x1="250" y1="210" x2="290" y2="110" />
                  <line x1="60" y1="250" x2="110" y2="310" />
                  <line x1="110" y1="310" x2="250" y2="210" />
                  <line x1="60" y1="250" x2="30" y2="140" />
                  <line x1="30" y1="140" x2="190" y2="80" />
                </g>
                <g fill="#14181c">
                  <circle cx="60" cy="250" r="7" />
                  <circle cx="190" cy="80" r="6" />
                  <circle cx="250" cy="210" r="8" />
                  <circle cx="110" cy="310" r="5" />
                  <circle cx="30" cy="140" r="5" />
                  <circle cx="290" cy="110" r="6" />
                </g>
                <circle cx="150" cy="180" r="14" fill="#d9482b" />
                <circle cx="150" cy="180" r="26" fill="none" stroke="#d9482b" strokeWidth="1" opacity="0.5" />
                <circle cx="150" cy="180" r="42" fill="none" stroke="#d9482b" strokeWidth="1" opacity="0.25" />
                <text x="172" y="163" fontFamily="monospace" fontSize="10" fill="#14181c" letterSpacing="1.5">SYNAPSE · 01</text>
              </svg>
              <p className="mt-2 font-display text-lg leading-snug">
                « La culture, c&apos;est ce qui reste quand on a tout oublié. »
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-ink-soft">— Édouard Herriot</p>
            </div>
          </div>
        </div>
      </section>

      {/* MODES */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <SectionLabel index="01">Les modes</SectionLabel>
        <h2 className="mt-3 max-w-2xl font-display text-3xl leading-tight sm:text-4xl">{content["home.modes_title"]}</h2>
        <p className="mt-3 max-w-xl text-ink-soft">{content["home.modes_subtitle"]}</p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <Link
            href="/culture"
            className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-ink bg-surface p-7 transition-colors hover:bg-ink hover:text-paper focus-ring"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="label-mono opacity-60">Mode 01</span>
                <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
              </div>
              <h3 className="mt-8 font-display text-3xl leading-tight">Culture générale</h3>
              <p className="mt-3 max-w-md text-sm opacity-75">{content["home.culture_desc"]}</p>
            </div>
            <div className="mt-10 flex items-center gap-4 border-t border-ink/15 pt-5 text-sm">
              <span className="font-mono text-xs">{levels?.length ?? 0} niveaux</span>
              <span className="font-mono text-xs opacity-60">progression par déblocage</span>
            </div>
          </Link>

          <Link
            href="/raisonnement"
            className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-ink bg-accent p-7 text-paper transition-colors hover:bg-accent-dark focus-ring"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="label-mono opacity-80">Mode 02</span>
                <Zap className="h-5 w-5" />
              </div>
              <h3 className="mt-8 font-display text-3xl leading-tight">Raisonnement</h3>
              <p className="mt-3 max-w-md text-sm opacity-90">{content["home.reasoning_desc"]}</p>
            </div>
            <div className="mt-10 flex items-center gap-4 border-t border-paper/30 pt-5 text-sm">
              <span className="font-mono text-xs">{tests?.length ?? 0} séries</span>
              <span className="font-mono text-xs opacity-80">indice de performance</span>
            </div>
          </Link>

          <Link
            href="/qi"
            className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-ink bg-ink p-7 text-paper transition-colors hover:bg-teal focus-ring"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="label-mono opacity-70">Mode 04</span>
                <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
              </div>
              <h3 className="mt-8 font-display text-3xl leading-tight">
                Test de <span className="text-teal group-hover:text-paper">QI</span>
              </h3>
              <p className="mt-3 max-w-md text-sm opacity-80">
                Quinze questions chronométrées pour estimer ton QI et découvrir quelle grande figure il évoque.
              </p>
            </div>
            <div className="mt-10 flex items-center gap-4 border-t border-paper/20 pt-5 text-sm">
              <span className="font-mono text-xs">70 → 215</span>
              <span className="font-mono text-xs opacity-70">Einstein au sommet</span>
            </div>
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-5 rounded-xl border border-line bg-surface px-6 py-5">
          <div className="min-w-0">
            <p className="label-mono text-ink-soft">Mode 03 · Quiz de niche</p>
            <p className="mt-1 font-display text-xl leading-snug">
              Football, animaux, Afrique, Sénégal, histoire, géographie…
            </p>
            {(cats ?? []).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(cats ?? []).slice(0, 12).map((c) => (
                  <span
                    key={c.id}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-paper/60 px-2.5 py-0.5 text-xs text-ink-soft"
                  >
                    {c.icon && <span aria-hidden="true">{c.icon}</span>} {c.name}
                  </span>
                ))}
              </div>
            )}
          </div>
          <ButtonLink href="/themes" variant="secondary" size="sm">
            Choisir un thème
          </ButtonLink>
        </div>
      </section>

      {/* DÉFI + CLASSEMENT */}
      <section className="border-y border-ink bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2">
          <div>
            <SectionLabel index="02">Défi du jour</SectionLabel>
            <h2 className="mt-3 font-display text-3xl">{content["home.daily_title"]}</h2>
            {daily ? (
              <div className="mt-6 rounded-xl border border-ink p-6">
                <p className="font-display text-2xl leading-snug">{daily.title}</p>
                {daily.description && <p className="mt-2 text-sm text-ink-soft">{daily.description}</p>}
                <div className="mt-5 flex flex-wrap items-center gap-4 font-mono text-xs text-ink-soft">
                  <span>{daily.question_count} questions</span>
                  <span>+{daily.points_reward} pts bonus</span>
                </div>
                <ButtonLink href="/defi" className="mt-6">
                  Voir le défi
                </ButtonLink>
              </div>
            ) : (
              <p className="mt-6 rounded-xl border border-dashed border-line px-6 py-8 text-ink-soft">
                {content["home.daily_empty"]}
              </p>
            )}
            {firstLevel && (
              <p className="mt-8 text-sm text-ink-soft">
                Nouveau ici ?{" "}
                <Link href={`/jouer/${firstLevel.id}`} className="font-semibold text-ink underline decoration-accent underline-offset-4">
                  Lancez le niveau « {firstLevel.name} »
                </Link>{" "}
                ({firstLevel.question_count} questions).
              </p>
            )}
          </div>

          <div>
            <SectionLabel index="03">Classement</SectionLabel>
            <div className="mt-3 flex items-baseline justify-between gap-4">
              <h2 className="font-display text-3xl">{content["home.leaderboard_title"]}</h2>
              <Link href="/classement" className="text-sm font-semibold underline decoration-accent underline-offset-4">
                Tout voir
              </Link>
            </div>
            <ol className="mt-6 divide-y divide-line rounded-xl border border-line bg-paper/40">
              {(top ?? []).length === 0 && (
                <li className="px-5 py-8 text-center text-sm text-ink-soft">Personne au classement pour l&apos;instant.</li>
              )}
              {(top ?? []).map((row, i) => (
                <li key={row.user_id} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="w-6 font-mono text-sm text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1 truncate font-medium">{row.display_name || row.username}</span>
                  <span className="hidden font-mono text-xs text-ink-soft sm:inline">
                    {row.levels_completed} niveau(x)
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold">
                    {i === 0 && <Trophy className="h-3.5 w-3.5 text-gold" />}
                    {row.total_points} pts
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* NIVEAUX APERÇU */}
      {levels && levels.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <SectionLabel index="04">Parcours</SectionLabel>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl">Les niveaux de culture générale</h2>
            <Link href="/culture" className="text-sm font-semibold underline decoration-accent underline-offset-4">
              Ouvrir le parcours
            </Link>
          </div>
          <div className="mt-8 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {levels.slice(0, 4).map((lvl, i) => (
              <div key={lvl.id} className="bg-surface p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-ink-soft">N° {String(i + 1).padStart(2, "0")}</span>
                  <Difficulty value={lvl.difficulty} />
                </div>
                <h3 className="mt-5 font-display text-2xl">{lvl.name}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{lvl.description}</p>
                <p className="mt-5 font-mono text-xs text-ink-soft">
                  {lvl.question_count} questions · {lvl.pass_score}% pour réussir
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
