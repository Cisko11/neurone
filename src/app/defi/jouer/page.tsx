import { getSql } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Défi du jour" };

export default async function PlayDailyPage() {
  const session = await getSession();
  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Connectez-vous pour jouer">
          <p>Le défi du jour demande un compte.</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/connexion?next=/defi" size="sm">Se connecter</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const sql = getSql();
  let payload: QuizPayload | null = null;
  let errorMessage = "";
  try {
    const rows = await sql`select public.start_daily_challenge(${session.userId}::uuid) as payload`;
    payload = (rows[0]?.payload ?? null) as QuizPayload | null;
  } catch (e) {
    errorMessage = (e as Error).message ?? "";
  }

  if (!payload) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Défi indisponible">
          <p>{readableError(errorMessage)}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/defi" variant="secondary" size="sm">Retour</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const meta = payload.meta as { title?: string; points_reward?: number };

  return (
    <QuizRunner
      kind="daily"
      payload={payload}
      title={meta.title ?? "Défi du jour"}
      subtitle={`${payload.questions.length} questions · bonus +${meta.points_reward ?? 0} pts`}
      backHref="/defi"
      backLabel="Défi du jour"
    />
  );
}
