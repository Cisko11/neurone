import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, X, RotateCcw } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getContent, getSessionProfile, gradeLabel } from "@/lib/data";
import { Badge, ButtonLink, SectionLabel, formatDuration } from "@/components/ui";
import type { AttemptDetail } from "@/lib/types";

export const metadata = { title: "Résultats" };

const KIND_LABEL: Record<string, string> = {
  niveau: "Niveau",
  test: "Test de raisonnement",
  defi: "Défi du jour",
  theme: "Quiz par thème",
};

export default async function ResultsPage({ params }: PageProps<"/resultats/[kind]/[id]">) {
  const { kind, id } = await params;
  const supabase = await createClient();
  const [content, session] = await Promise.all([getContent(), getSessionProfile()]);
  if (!session) notFound();

  const isTest = kind === "test";
  let attempt:
    | {
        id: string;
        score_points: number;
        max_points?: number;
        correct_count: number;
        total_count: number;
        score_percent?: number;
        performance_index?: number;
        duration_seconds: number;
        details: AttemptDetail[];
        created_at: string;
        level_id?: string | null;
        category_id?: string | null;
        test_id?: string | null;
        score_percent_raw?: number;
      }
    | null = null;

  if (isTest) {
    const { data } = await supabase
      .from("test_attempts")
      .select("id, test_id, score_points, max_points, correct_count, total_count, performance_index, duration_seconds, details, created_at")
      .eq("id", id)
      .eq("user_id", session.userId)
      .maybeSingle();
    if (data) attempt = { ...data, details: (data.details ?? []) as AttemptDetail[] };
  } else {
    const { data } = await supabase
      .from("game_attempts")
      .select("id, kind, level_id, category_id, challenge_id, score_points, correct_count, total_count, score_percent, duration_seconds, details, created_at")
      .eq("id", id)
      .eq("user_id", session.userId)
      .maybeSingle();
    if (data) attempt = { ...data, details: (data.details ?? []) as AttemptDetail[] };
  }
  if (!attempt) notFound();

  const details = attempt.details;
  const optionIds = Array.from(
    new Set(details.flatMap((d) => [d.selected_option_id, d.correct_option_id]).filter(Boolean) as string[]),
  );
  const optionLabels = new Map<string, string>();
  if (optionIds.length > 0) {
    const table = isTest ? "reasoning_options" : "question_options";
    const { data: options } = await supabase.from(table).select("id, label").in("id", optionIds);
    for (const o of options ?? []) optionLabels.set(o.id, o.label);
  }

  const percent = isTest
    ? Number(attempt.performance_index ?? 0)
    : Number(attempt.score_percent ?? 0);
  const passed = isTest ? percent >= 50 : percent >= 70;
  const grade = gradeLabel(percent, content);

  const retryHref = isTest
    ? `/tests/${attempt.test_id}`
    : kind === "defi"
      ? "/defi/jouer"
      : kind === "theme"
        ? `/themes/${attempt.category_id}`
        : `/jouer/${attempt.level_id}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionLabel index="Résultats">{KIND_LABEL[kind] ?? "Partie"}</SectionLabel>

      <div className="mt-4 grid gap-8 rounded-2xl border border-ink bg-surface p-7 sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="label-mono text-ink-soft">{isTest ? "Indice de performance" : "Score"}</p>
          <p className="mt-2 font-display text-6xl leading-none sm:text-7xl">
            {isTest ? percent.toFixed(0) : percent}
            <span className="text-2xl text-ink-soft">/100</span>
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Badge tone={passed ? "teal" : "accent"}>{passed ? "Objectif atteint" : "Objectif manqué"}</Badge>
            <span className="text-sm text-ink-soft">
              {grade} · {attempt.correct_count}/{attempt.total_count} bonnes réponses
            </span>
          </div>
          <p className="mt-4 text-sm text-ink-soft">
            +{attempt.score_points} points gagnés · temps {formatDuration(attempt.duration_seconds)}
          </p>
        </div>
        <div className="flex flex-col gap-3 md:min-w-52">
          <ButtonLink href={retryHref}>
            <RotateCcw className="h-4 w-4" /> Rejouer
          </ButtonLink>
          <ButtonLink
            href={kind === "test" ? "/raisonnement" : kind === "theme" ? "/themes" : "/culture"}
            variant="secondary"
          >
            {kind === "test" ? "Tous les tests" : kind === "theme" ? "Tous les thèmes" : "Tous les niveaux"}
          </ButtonLink>
        </div>
      </div>

      {kind === "niveau" && attempt.level_id && (
        <p className="mt-4 text-sm text-ink-soft">
          Votre progression est enregistrée.{" "}
          <Link href="/culture" className="font-semibold text-ink underline decoration-accent underline-offset-4">
            Voir le parcours
          </Link>
        </p>
      )}

      <h2 className="mt-12 font-display text-2xl">Correction détaillée</h2>
      <ol className="mt-5 space-y-4">
        {details.map((d, i) => (
          <li
            key={d.question_id + i}
            className={`rounded-xl border p-5 sm:p-6 ${d.is_correct ? "border-teal/30 bg-teal/[0.03]" : "border-accent/30 bg-accent/[0.03]"}`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  d.is_correct ? "bg-teal text-paper" : "bg-accent text-paper"
                }`}
              >
                {d.is_correct ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg leading-snug">
                  <span className="mr-2 font-mono text-xs text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
                  {d.prompt}
                </p>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-ink-soft">Votre réponse :</dt>
                    <dd className={d.is_correct ? "font-medium text-teal" : "font-medium text-accent-dark"}>
                      {d.selected_option_id ? optionLabels.get(d.selected_option_id) ?? "—" : "Sans réponse"}
                    </dd>
                  </div>
                  {!d.is_correct && (
                    <div className="flex gap-2">
                      <dt className="shrink-0 text-ink-soft">Bonne réponse :</dt>
                      <dd className="font-medium text-teal">
                        {d.correct_option_id ? optionLabels.get(d.correct_option_id) ?? "—" : "—"}
                      </dd>
                    </div>
                  )}
                </dl>
                {d.explanation && (
                  <div className="mt-3 border-l-2 border-line pl-3 text-sm text-ink-soft">
                    <span className="label-mono mr-2 text-ink">Explication</span>
                    {d.explanation}
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
