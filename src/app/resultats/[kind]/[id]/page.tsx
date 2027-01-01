import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, X, RotateCcw } from "lucide-react";
import { getSql } from "@/lib/db";
import { getContent, getSessionProfile, gradeLabel } from "@/lib/data";
import { Badge, ButtonLink, SectionLabel, formatDuration } from "@/components/ui";
import type { AttemptDetail } from "@/lib/types";
import { IQ_FIGURES, compareIq, computeIq, iqBand, iqPosition, scoreTone } from "@/lib/iq";

export const metadata = { title: "Résultats" };

const KIND_LABEL: Record<string, string> = {
  niveau: "Niveau",
  test: "Test de raisonnement",
  defi: "Défi du jour",
  theme: "Quiz par thème",
};

export default async function ResultsPage({ params }: PageProps<"/resultats/[kind]/[id]">) {
  const { kind, id } = await params;
  const sql = getSql();
  const [content, session] = await Promise.all([getContent(), getSessionProfile()]);
  if (!session) notFound();

  const isTest = kind === "test";
  type Attempt = {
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
  };
  let attempt: Attempt | null = null;

  try {
    if (isTest) {
      const rows = await sql`
        select id, test_id, score_points, max_points, correct_count, total_count, performance_index, duration_seconds, details, created_at
        from public.test_attempts where id = ${id}::uuid and user_id = ${session.userId}::uuid limit 1`;
      const data = rows[0];
      if (data) attempt = { ...data, details: (data.details ?? []) as AttemptDetail[] } as Attempt;
    } else {
      const rows = await sql`
        select id, kind, level_id, category_id, challenge_id, score_points, correct_count, total_count, score_percent, duration_seconds, details, created_at
        from public.game_attempts where id = ${id}::uuid and user_id = ${session.userId}::uuid limit 1`;
      const data = rows[0];
      if (data) attempt = { ...data, details: (data.details ?? []) as AttemptDetail[] } as Attempt;
    }
  } catch {
    attempt = null;
  }
  if (!attempt) notFound();
  const found: Attempt = attempt;

  const details = found.details;
  const optionIds = Array.from(
    new Set(details.flatMap((d) => [d.selected_option_id, d.correct_option_id]).filter(Boolean) as string[]),
  );
  const optionLabels = new Map<string, string>();
  if (optionIds.length > 0) {
    const options = isTest
      ? await sql`select id, label from public.reasoning_options where id = any(${optionIds}::uuid[])`
      : await sql`select id, label from public.question_options where id = any(${optionIds}::uuid[])`;
    for (const o of options) optionLabels.set(o.id as string, o.label as string);
  }

  let testScoreMode: string | null = null;
  if (isTest && attempt.test_id) {
    const rows = await sql`select score_mode from public.reasoning_tests where id = ${attempt.test_id}::uuid limit 1`;
    testScoreMode = (rows[0]?.score_mode as string | undefined) ?? null;
  }
  const isIq = isTest && testScoreMode === "iq";

  const percent = isTest
    ? Number(attempt.performance_index ?? 0)
    : Number(attempt.score_percent ?? 0);
  const passed = isIq ? true : isTest ? percent >= 50 : percent >= 70;
  const grade = gradeLabel(percent, content);
  const tone = scoreTone(percent);
  const iq = isIq ? computeIq(percent) : 0;
  const band = isIq ? iqBand(iq) : null;
  const cmp = isIq ? compareIq(iq) : null;

  const retryHref = isIq
    ? "/qi/jouer"
    : isTest
      ? `/tests/${attempt.test_id}`
      : kind === "defi"
        ? "/defi/jouer"
        : kind === "theme"
          ? `/themes/${attempt.category_id}`
          : `/jouer/${attempt.level_id}`;
  const listHref = isIq ? "/qi" : isTest ? "/raisonnement" : kind === "theme" ? "/themes" : "/culture";
  const listLabel = isIq ? "Comprendre le test" : isTest ? "Tous les tests" : kind === "theme" ? "Tous les thèmes" : "Tous les niveaux";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionLabel index="Résultats">{isIq ? "Test de QI" : KIND_LABEL[kind] ?? "Partie"}</SectionLabel>

      {isIq && band && cmp ? (
        <div className="mt-4 rounded-2xl border border-ink bg-surface p-7 sm:p-10">
          <div className="grid gap-8 md:grid-cols-[auto_1fr] md:items-center">
            <div className="rounded-xl border border-line bg-paper/60 px-8 py-6 text-center">
              <p className="label-mono text-ink-soft">Ton QI estimé</p>
              <p className={`mt-2 font-display text-7xl leading-none ${band.color}`}>{iq}</p>
              <div className="mt-4 flex justify-center">
                <Badge tone={band.tone}>{band.label}</Badge>
              </div>
            </div>
            <div>
              <p className="label-mono text-ink-soft">Comparaison</p>
              <p className={`mt-2 font-display text-2xl leading-snug ${band.color}`}>{cmp.message}</p>
              {cmp.figure && (
                <div className="mt-4 flex items-center gap-3 rounded-lg border border-line bg-paper/50 px-4 py-3">
                  <span className="text-2xl" aria-hidden="true">
                    {cmp.figure.emoji}
                  </span>
                  <span>
                    <span className="font-semibold">{cmp.figure.name}</span>
                    <span className="text-sm text-ink-soft"> — {cmp.figure.role} · QI {cmp.figure.iq}</span>
                  </span>
                </div>
              )}
              <p className="mt-4 text-sm text-ink-soft">
                {attempt.correct_count}/{attempt.total_count} bonnes réponses · +{attempt.score_points} points gagnés ·
                temps {formatDuration(attempt.duration_seconds)}
              </p>
            </div>
          </div>

          <div className="mt-8" aria-hidden="true">
            <div className="relative h-4 rounded-full bg-line">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-accent via-gold to-teal"
                style={{ width: `${iqPosition(iq)}%` }}
              />
              <div
                className="absolute top-1/2 h-6 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper bg-ink"
                style={{ left: `${iqPosition(iq)}%` }}
              />
            </div>
            <div className="relative mt-2 h-4 font-mono text-[10px] text-ink-soft">
              <span className="absolute left-0">70</span>
              {IQ_FIGURES.filter((f) => [120, 150, 185, 215].includes(f.iq)).map((f) => (
                <span key={f.iq} className="absolute -translate-x-1/2" style={{ left: `${iqPosition(f.iq)}%` }}>
                  {f.iq}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-6">
            <ButtonLink href={retryHref}>
              <RotateCcw className="h-4 w-4" /> Refaire le test
            </ButtonLink>
            <ButtonLink href={listHref} variant="secondary">
              {listLabel}
            </ButtonLink>
          </div>
          <p className="mt-4 text-xs text-ink-soft">
            Estimation ludique, pas un diagnostic psychologique. La moyenne mondiale est de 100.
          </p>
        </div>
      ) : (
        <div className={`mt-4 grid gap-8 rounded-2xl border border-ink border-l-8 bg-surface p-7 sm:p-10 md:grid-cols-[1fr_auto] md:items-center ${tone.bar}`}>
          <div>
            <p className="label-mono text-ink-soft">{isTest ? "Indice de performance" : "Score"}</p>
            <p className={`mt-2 font-display text-6xl leading-none sm:text-7xl ${tone.color}`}>
              {isTest ? percent.toFixed(0) : percent}
              <span className="text-2xl text-ink-soft">/100</span>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Badge tone={passed ? "teal" : "accent"}>{passed ? "Objectif atteint" : "Objectif manqué"}</Badge>
              <span className={`text-sm font-semibold ${tone.color}`}>{tone.label}</span>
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
            <ButtonLink href={listHref} variant="secondary">
              {listLabel}
            </ButtonLink>
          </div>
        </div>
      )}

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
