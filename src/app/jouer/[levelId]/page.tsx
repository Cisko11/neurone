import { getSql } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Quiz" };

export default async function PlayLevelPage({ params }: PageProps<"/jouer/[levelId]">) {
  const { levelId } = await params;
  const session = await getSession();
  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Connectez-vous pour jouer">
          <p>Ce niveau demande un compte.</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href={`/connexion?next=/jouer/${levelId}`} size="sm">Se connecter</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const sql = getSql();
  const levels = await sql`select name, difficulty from public.levels where id = ${levelId}::uuid limit 1`;
  const level = levels[0] ?? null;

  let payload: QuizPayload | null = null;
  let errorMessage = "";
  try {
    const rows = await sql`select public.start_level_quiz(${session.userId}::uuid, ${levelId}::uuid) as payload`;
    payload = (rows[0]?.payload ?? null) as QuizPayload | null;
  } catch (e) {
    errorMessage = (e as Error).message ?? "";
  }

  if (!payload) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Impossible de lancer ce niveau">
          <p>{readableError(errorMessage)}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/culture" variant="secondary" size="sm">Retour aux niveaux</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const meta = payload.meta as { name?: string; pass_score?: number; question_count?: number };

  return (
    <QuizRunner
      kind="level"
      payload={payload}
      title={meta.name ?? (level?.name as string | undefined) ?? "Culture générale"}
      subtitle={`Réussite à ${meta.pass_score ?? 70}% · ${payload.questions.length} questions`}
      backHref="/culture"
      backLabel="Culture générale"
    />
  );
}
