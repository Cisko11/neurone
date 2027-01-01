import { getSql } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Test de QI" };

export default async function PlayQiPage() {
  const session = await getSession();
  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Connectez-vous pour passer le test">
          <p>Le test de QI demande un compte.</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/connexion?next=/qi" size="sm">Se connecter</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const sql = getSql();
  const tests = await sql`
    select id from public.reasoning_tests
    where score_mode = 'iq' and is_active
    order by sort_order limit 1`;
  const test = tests[0] ?? null;

  if (!test) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Test de QI indisponible">
          <p>Le test n&apos;est pas encore publié.</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/qi" variant="secondary" size="sm">Retour</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  let payload: QuizPayload | null = null;
  let errorMessage = "";
  try {
    const rows = await sql`select public.start_reasoning_test(${session.userId}::uuid, ${test.id}::uuid) as payload`;
    payload = (rows[0]?.payload ?? null) as QuizPayload | null;
  } catch (e) {
    errorMessage = (e as Error).message ?? "";
  }

  if (!payload) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Impossible de lancer le test de QI">
          <p>{readableError(errorMessage)}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/qi" variant="secondary" size="sm">Retour</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const meta = payload.meta as { title?: string; duration_seconds?: number };
  const duration = Number(meta.duration_seconds ?? 600);

  return (
    <QuizRunner
      kind="reasoning"
      payload={payload}
      title={meta.title ?? "Test de QI"}
      subtitle={`${payload.questions.length} questions · ${Math.round(duration / 60)} minutes · résultat en QI`}
      durationSeconds={duration}
      backHref="/qi"
      backLabel="Test de QI"
    />
  );
}
