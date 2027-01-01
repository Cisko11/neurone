import { getSql } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Test de raisonnement" };

export default async function PlayTestPage({ params }: PageProps<"/tests/[testId]">) {
  const { testId } = await params;
  const session = await getSession();
  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Connectez-vous pour jouer">
          <p>Ce test demande un compte.</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href={`/connexion?next=/tests/${testId}`} size="sm">Se connecter</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const sql = getSql();
  let payload: QuizPayload | null = null;
  let errorMessage = "";
  try {
    const rows = await sql`select public.start_reasoning_test(${session.userId}::uuid, ${testId}::uuid) as payload`;
    payload = (rows[0]?.payload ?? null) as QuizPayload | null;
  } catch (e) {
    errorMessage = (e as Error).message ?? "";
  }

  if (!payload) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Impossible de lancer ce test">
          <p>{readableError(errorMessage)}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/raisonnement" variant="secondary" size="sm">Retour aux tests</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const meta = payload.meta as { title?: string; duration_seconds?: number };
  const duration = Number(meta.duration_seconds ?? 900);

  return (
    <QuizRunner
      kind="reasoning"
      payload={payload}
      title={meta.title ?? "Test de raisonnement"}
      subtitle={`${payload.questions.length} exercices · ${Math.round(duration / 60)} minutes`}
      durationSeconds={duration}
      backHref="/raisonnement"
      backLabel="Raisonnement"
    />
  );
}
