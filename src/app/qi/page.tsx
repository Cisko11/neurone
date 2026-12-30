import { Brain, Clock, ListChecks, Play, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/data";
import { Badge, ButtonLink, EmptyState, SectionLabel } from "@/components/ui";
import { IQ_FIGURES, compareIq, computeIq, iqBand } from "@/lib/iq";

export const metadata = { title: "Test de QI" };

export default async function QiPage() {
  const supabase = await createClient();
  const [session, { data: test }] = await Promise.all([
    getSessionProfile(),
    supabase
      .from("reasoning_tests")
      .select("id, title, description, duration_seconds")
      .eq("score_mode", "iq")
      .eq("is_active", true)
      .order("sort_order")
      .limit(1)
      .maybeSingle(),
  ]);

  let questionCount = 0;
  let best: { iq: number; attemptId: string } | null = null;

  if (test) {
    const { count } = await supabase
      .from("reasoning_exercises")
      .select("id", { count: "exact", head: true })
      .eq("test_id", test.id);
    questionCount = count ?? 0;

    if (session) {
      const { data: attempts } = await supabase
        .from("test_attempts")
        .select("id, performance_index")
        .eq("user_id", session.userId)
        .eq("test_id", test.id)
        .order("performance_index", { ascending: false })
        .limit(1);
      const top = attempts?.[0];
      if (top) best = { iq: computeIq(Number(top.performance_index)), attemptId: top.id };
    }
  }

  const minutes = test ? Math.max(1, Math.round(Number(test.duration_seconds ?? 600) / 60)) : 10;
  const bestBand = best ? iqBand(best.iq) : null;
  const bestCmp = best ? compareIq(best.iq) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionLabel index="Mode 04">Test de QI</SectionLabel>
      <div className="mt-3 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">
            Quel est ton <span className="text-teal">QI</span> ?
          </h1>
          <p className="mt-4 max-w-xl text-ink-soft">
            {test?.description ??
              "Un test court et chronométré pour estimer votre QI et découvrir quelle grande figure il évoque."}
          </p>

          <div className="mt-6 grid max-w-xl grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line text-center">
            <div className="bg-surface px-3 py-3">
              <p className="inline-flex items-center gap-1 font-display text-2xl">
                <ListChecks className="h-5 w-5 text-ink-soft" /> {questionCount}
              </p>
              <p className="label-mono mt-1 text-ink-soft">Questions</p>
            </div>
            <div className="bg-surface px-3 py-3">
              <p className="inline-flex items-center gap-1 font-display text-2xl">
                <Clock className="h-5 w-5 text-ink-soft" /> {minutes} min
              </p>
              <p className="label-mono mt-1 text-ink-soft">Chrono</p>
            </div>
            <div className="bg-surface px-3 py-3">
              <p className="font-display text-2xl">70–215</p>
              <p className="label-mono mt-1 text-ink-soft">Échelle</p>
            </div>
          </div>

          {!test ? (
            <div className="mt-8">
              <EmptyState title="Test de QI indisponible">
                Le test n&apos;est pas encore publié. Revenez bientôt.
              </EmptyState>
            </div>
          ) : (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {session ? (
                <ButtonLink href="/qi/jouer" size="md">
                  <Play className="h-4 w-4" /> {best ? "Refaire le test" : "Commencer le test"}
                </ButtonLink>
              ) : (
                <ButtonLink href="/connexion?next=/qi">Se connecter pour passer le test</ButtonLink>
              )}
              {best && bestBand && (
                <ButtonLink href={`/resultats/test/${best.attemptId}`} variant="secondary">
                  Revoir mon dernier résultat
                </ButtonLink>
              )}
            </div>
          )}

          {best && bestBand && bestCmp && (
            <div className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border border-ink bg-surface px-5 py-4">
              <div>
                <p className="label-mono text-ink-soft">Ton meilleur QI</p>
                <p className={`mt-1 font-display text-4xl leading-none ${bestBand.color}`}>{best.iq}</p>
              </div>
              <div className="min-w-0 flex-1">
                <Badge tone={bestBand.tone}>{bestBand.label}</Badge>
                <p className="mt-2 text-sm text-ink-soft">{bestCmp.message}</p>
              </div>
            </div>
          )}

          <p className="mt-6 max-w-xl text-xs text-ink-soft">
            <Sparkles className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
            Le QI affiché est une estimation ludique, pas un diagnostic psychologique. Il se travaille :
            rejoue pour progresser.
          </p>
        </div>

        <aside className="rounded-xl border border-line bg-surface p-6">
          <p className="label-mono flex items-center gap-2 text-ink-soft">
            <Brain className="h-4 w-4" /> Le barème des grands noms
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            Plus tu réponds juste, plus ton QI grimpe. Quinze bonnes réponses et tu égales Albert Einstein.
          </p>
          <ol className="mt-5 divide-y divide-line">
            {[...IQ_FIGURES].reverse().map((f) => (
              <li key={f.iq} className="flex items-center gap-3 py-2.5">
                <span className="w-10 font-mono text-sm font-semibold text-ink">{f.iq}</span>
                <span className="text-lg" aria-hidden="true">
                  {f.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{f.name}</span>
                  <span className="block truncate text-xs text-ink-soft">{f.role}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 border-t border-line pt-3 text-xs text-ink-soft">
            Sous 110 : la moyenne mondiale (100) ou un encouragement pour progresser.
          </p>
        </aside>
      </div>
    </div>
  );
}
