"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import type { QuizPayload } from "@/lib/types";
import { submitQuiz } from "@/lib/actions/play";
import { buttonClass, formatDuration } from "@/components/ui";
import { ArrowLeft, Check, Timer, Volume2, VolumeX } from "lucide-react";

type Kind = "level" | "reasoning" | "daily" | "category";

const RESULT_SEGMENT: Record<Kind, string> = {
  level: "niveau",
  reasoning: "test",
  daily: "defi",
  category: "theme",
};

const AUTO_NEXT_MS = 420;
const DEFAULT_PER_QUESTION_SECONDS = 20;

export function QuizRunner({
  kind,
  payload,
  title,
  subtitle,
  durationSeconds,
  perQuestionSeconds,
  backHref,
  backLabel = "Retour",
}: {
  kind: Kind;
  payload: QuizPayload;
  title: string;
  subtitle?: string;
  durationSeconds?: number;
  perQuestionSeconds?: number;
  backHref: string;
  backLabel?: string;
}) {
  const router = useRouter();
  const questions = payload.questions;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(durationSeconds ?? 0);
  const [qLeftMs, setQLeftMs] = useState((perQuestionSeconds ?? DEFAULT_PER_QUESTION_SECONDS) * 1000);
  const [qBudgetMs, setQBudgetMs] = useState((perQuestionSeconds ?? DEFAULT_PER_QUESTION_SECONDS) * 1000);
  const [soundOn, setSoundOn] = useState(true);

  const startedAt = useRef(0);
  const submittedRef = useRef(false);
  const answersRef = useRef<Record<string, string>>({});
  const lockedRef = useRef(false);
  const indexRef = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);
  const soundRef = useRef(true);
  const totalDeadlineRef = useRef<number | null>(null);
  const qDeadlineRef = useRef(0);
  const qBudgetRef = useRef((perQuestionSeconds ?? DEFAULT_PER_QUESTION_SECONDS) * 1000);
  const lastTickRef = useRef(0);

  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  const ensureAudio = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioRef.current) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      audioRef.current = new Ctor();
    }
    if (audioRef.current.state === "suspended") void audioRef.current.resume();
    return audioRef.current;
  }, []);

  const beep = useCallback(
    (freq: number, duration: number, volume: number, type: OscillatorType = "triangle") => {
      if (!soundRef.current) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration + 0.02);
      } catch {
        // Audio indisponible : on continue sans son.
      }
    },
    [ensureAudio],
  );

  useEffect(() => {
    soundRef.current = soundOn;
    if (soundOn) ensureAudio();
  }, [soundOn, ensureAudio]);

  const finish = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError(null);
    const duration = startedAt.current ? Math.round((performance.now() - startedAt.current) / 1000) : 0;
    const result = await submitQuiz(payload.session_id, answersRef.current, duration);
    if (result.error || !result.attempt_id) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(result.error ?? "Impossible d'enregistrer la partie.");
      return;
    }
    router.push(`/resultats/${RESULT_SEGMENT[kind]}/${result.attempt_id}`);
  }, [kind, payload.session_id, router]);

  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  const advance = useCallback(() => {
    if (indexRef.current >= questions.length - 1) {
      void finishRef.current();
    } else {
      indexRef.current += 1;
      setIndex(indexRef.current);
    }
  }, [questions.length]);

  // Minuteur total (tests de raisonnement).
  useEffect(() => {
    if (!durationSeconds) return;
    totalDeadlineRef.current = Date.now() + durationSeconds * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((totalDeadlineRef.current! - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        clearInterval(id);
        void finishRef.current();
      }
    }, 250);
    return () => clearInterval(id);
  }, [durationSeconds]);

  // Minuteur par question : la barre se vide, tic-tac, puis passage automatique.
  useEffect(() => {
    const isReasoning = !perQuestionSeconds && Boolean(durationSeconds);
    let budget: number;
    if (isReasoning && totalDeadlineRef.current) {
      const leftTotal = Math.max(0, totalDeadlineRef.current - Date.now());
      budget = Math.max(6000, leftTotal / Math.max(1, questions.length - index));
    } else {
      budget = (perQuestionSeconds ?? DEFAULT_PER_QUESTION_SECONDS) * 1000;
    }
    qBudgetRef.current = Math.max(1, budget);
    qDeadlineRef.current = Date.now() + qBudgetRef.current;
    lastTickRef.current = Math.ceil(qBudgetRef.current / 1000);
    lockedRef.current = false;

    const id = setInterval(() => {
      const left = Math.max(0, qDeadlineRef.current - Date.now());
      setQBudgetMs(qBudgetRef.current);
      setQLeftMs(left);
      const sec = Math.ceil(left / 1000);
      if (sec > 0 && sec !== lastTickRef.current) {
        lastTickRef.current = sec;
        if (sec <= 5) beep(1180, 0.07, 0.05, "square");
        else beep(720, 0.035, 0.03, "triangle");
      }
      if (left <= 0 && !lockedRef.current) {
        lockedRef.current = true;
        clearInterval(id);
        beep(300, 0.14, 0.05, "sawtooth");
        advance();
      }
    }, 100);
    return () => clearInterval(id);
  }, [index, perQuestionSeconds, durationSeconds, questions.length, beep, advance]);

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const progress = Math.round(((index + 1) / questions.length) * 100);
  const answeredCount = Object.keys(answers).length;
  const qSecondsLeft = Math.ceil(qLeftMs / 1000);
  const barPercent = Math.max(0, Math.min(100, (qLeftMs / Math.max(1, qBudgetMs)) * 100));
  const urgent = qLeftMs <= 5000;

  const selectOption = (questionId: string, optionId: string) => {
    if (lockedRef.current || submittedRef.current || !question) return;
    lockedRef.current = true;
    beep(900, 0.05, 0.045, "sine");
    const next = { ...answersRef.current, [questionId]: optionId };
    answersRef.current = next;
    setAnswers(next);
    window.setTimeout(() => {
      lockedRef.current = false;
      advance();
    }, AUTO_NEXT_MS);
  };

  const goBack = () => {
    if (lockedRef.current || submitting) return;
    if (indexRef.current > 0) {
      indexRef.current -= 1;
      setIndex(indexRef.current);
    }
  };

  if (!question) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={backHref} className="text-sm text-ink-soft hover:text-ink inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> {backLabel}
          </Link>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-soft transition-colors hover:border-ink hover:text-ink"
            aria-label={soundOn ? "Couper le son" : "Activer le son"}
            aria-pressed={soundOn}
            title={soundOn ? "Couper le son" : "Activer le son"}
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          {durationSeconds ? (
            <div
              className={clsx(
                "rounded-lg border px-4 py-2 text-right font-mono",
                remaining <= 30 ? "border-accent text-accent" : "border-ink",
              )}
              aria-live="polite"
              aria-label="Temps restant"
            >
              <span className="block text-[10px] uppercase tracking-widest text-ink-soft">Temps</span>
              <span className="text-xl font-semibold tabular-nums">{formatDuration(remaining)}</span>
            </div>
          ) : (
            <p className="font-mono text-xs text-ink-soft">
              {answeredCount}/{questions.length} répondues
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${progress}%` }} />
      </div>

      {/* Barre de temps par question */}
      <div className="mt-5">
        <div
          className="h-3 w-full overflow-hidden rounded-full border border-ink/15 bg-line/70"
          role="progressbar"
          aria-label="Temps restant pour cette question"
          aria-valuemin={0}
          aria-valuemax={Math.round(qBudgetMs / 1000)}
          aria-valuenow={qSecondsLeft}
        >
          <div
            className={clsx(
              "h-full rounded-full transition-[width] duration-100 ease-linear",
              urgent ? "bg-accent bar-urgent" : "bg-ink",
            )}
            style={{ width: `${barPercent}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-ink-soft">
          <span className={clsx("inline-flex items-center gap-1", urgent && "font-semibold text-accent")}>
            <Timer className="h-3.5 w-3.5" /> {qSecondsLeft} s
          </span>
          <span>Réponse → question suivante automatique</span>
        </div>
      </div>

      <div
        key={question.id}
        className="question-enter mt-6 rounded-xl border border-line bg-surface p-5 sm:p-8"
      >
        <div className="flex items-center justify-between">
          <span className="label-mono text-ink-soft">
            Question {String(index + 1).padStart(2, "0")} / {String(questions.length).padStart(2, "0")}
          </span>
          {typeof question.points === "number" && (
            <span className="font-mono text-xs text-ink-soft">{question.points} pts</span>
          )}
        </div>
        <h2 className="mt-4 font-display text-xl leading-snug sm:text-2xl">{question.prompt}</h2>
        {question.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={question.image_url}
            alt="Illustration de la question"
            className="mt-4 max-h-64 w-full rounded-lg border border-line object-cover"
          />
        )}

        <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="Propositions">
          {question.options.map((opt, i) => {
            const selected = answers[question.id] === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => selectOption(question.id, opt.id)}
                className={clsx(
                  "focus-ring flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left transition-all duration-150 active:scale-[0.99]",
                  selected
                    ? "border-ink bg-ink text-paper shadow-sm"
                    : "border-line bg-paper/40 hover:border-ink/60 hover:bg-paper",
                )}
              >
                <span
                  className={clsx(
                    "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs transition-colors",
                    selected ? "border-paper/50 bg-paper text-ink" : "border-line text-ink-soft",
                  )}
                >
                  {selected ? <Check className="h-3.5 w-3.5" /> : String.fromCharCode(65 + i)}
                </span>
                <span className="text-sm sm:text-base">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-md border border-accent/40 bg-accent/5 px-3 py-2 text-sm text-accent-dark">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-4">
        <button
          type="button"
          className={buttonClass("secondary", "sm")}
          disabled={index === 0 || submitting}
          onClick={goBack}
        >
          <ArrowLeft className="h-4 w-4" /> Précédent
        </button>

        <div className="hidden gap-1 sm:flex" aria-hidden="true">
          {questions.map((q, i) => (
            <span
              key={q.id}
              className={clsx(
                "h-2.5 w-2.5 rounded-full border transition-colors",
                i === index ? "border-ink bg-ink" : answers[q.id] ? "border-ink bg-ink/40" : "border-line",
              )}
            />
          ))}
        </div>

        {isLast ? (
          <button
            type="button"
            className={buttonClass("ghost", "sm")}
            disabled={submitting}
            onClick={() => finish()}
          >
            {submitting ? "Validation…" : "Terminer maintenant"}
          </button>
        ) : (
          <span className="text-xs text-ink-soft">
            {questions.length - answeredCount} sans réponse
          </span>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-ink-soft">
        Touchez une réponse : elle est enregistrée et la suite part toute seule. La barre qui se vide
        fait passer à la question suivante.
      </p>
    </div>
  );
}
