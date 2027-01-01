import Link from "next/link";
import { CalendarDays, Check } from "lucide-react";
import { getSql } from "@/lib/db";
import { getContent, getSessionProfile } from "@/lib/data";
import { Badge, ButtonLink, SectionLabel } from "@/components/ui";

export const metadata = { title: "Défi du jour" };

export default async function DailyPage() {
  const sql = getSql();
  const [content, session] = await Promise.all([getContent(), getSessionProfile()]);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

  const challengeRows = await sql`
    select id, day, title, description, level_id, category_id, question_count, points_reward, is_active
    from public.daily_challenges where is_active and day = ${today}::date limit 1`;
  const challenge = (challengeRows[0] ?? null) as {
    id: string;
    day: string;
    title: string;
    description: string | null;
    level_id: string | null;
    category_id: string | null;
    question_count: number;
    points_reward: number;
    is_active: boolean;
  } | null;

  let completion: { best_score_percent: number; points_earned: number } | null = null;
  if (challenge && session) {
    const rows = await sql`
      select best_score_percent, points_earned from public.daily_completions
      where user_id = ${session.userId}::uuid and challenge_id = ${challenge.id}::uuid limit 1`;
    if (rows[0]) completion = rows[0] as unknown as { best_score_percent: number; points_earned: number };
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionLabel index="Défi">Aujourd&apos;hui</SectionLabel>
      <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{content["home.daily_title"]}</h1>
      <p className="mt-4 max-w-xl text-ink-soft">
        Un petit mélange tiré parmi les questions actives. Réussissez-le pour empocher un bonus de points,
        une seule fois par jour.
      </p>

      {!challenge ? (
        <div className="mt-10 rounded-xl border border-dashed border-line bg-surface/50 px-6 py-12 text-center">
          <CalendarDays className="mx-auto h-8 w-8 text-ink-soft" />
          <p className="mt-4 font-display text-2xl">{content["home.daily_empty"]}</p>
        </div>
      ) : (
        <div className="mt-10 rounded-xl border border-ink bg-surface p-7 sm:p-9">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="accent">Défi du {new Date(challenge.day + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</Badge>
            {completion && (
              <Badge tone="teal">
                <Check className="h-3 w-3" /> Déjà relevé · {completion.best_score_percent}%
              </Badge>
            )}
          </div>
          <h2 className="mt-4 font-display text-3xl leading-snug">{challenge.title}</h2>
          {challenge.description && <p className="mt-3 text-ink-soft">{challenge.description}</p>}

          <dl className="mt-7 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line text-center">
            <div className="bg-paper/60 px-3 py-4">
              <dt className="label-mono text-ink-soft">Questions</dt>
              <dd className="mt-1 font-display text-3xl">{challenge.question_count}</dd>
            </div>
            <div className="bg-paper/60 px-3 py-4">
              <dt className="label-mono text-ink-soft">Bonus</dt>
              <dd className="mt-1 font-display text-3xl">+{challenge.points_reward}</dd>
            </div>
            <div className="bg-paper/60 px-3 py-4">
              <dt className="label-mono text-ink-soft">Seuil</dt>
              <dd className="mt-1 font-display text-3xl">70%</dd>
            </div>
          </dl>

          <div className="mt-7">
            {!session ? (
              <ButtonLink href="/connexion?next=/defi">Se connecter pour relever le défi</ButtonLink>
            ) : (
              <Link
                href="/defi/jouer"
                className="inline-flex items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper hover:bg-accent transition-colors focus-ring"
              >
                {completion ? "Rejouer le défi" : "Relever le défi"}
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
