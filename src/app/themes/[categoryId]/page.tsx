import { getSql } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Quiz par thème" };

export default async function PlayThemePage({ params }: PageProps<"/themes/[categoryId]">) {
  const { categoryId } = await params;
  const session = await getSession();
  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Connectez-vous pour jouer">
          <p>Ce quiz demande un compte.</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href={`/connexion?next=/themes/${categoryId}`} size="sm">Se connecter</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const sql = getSql();
  let payload: QuizPayload | null = null;
  let errorMessage = "";
  try {
    const rows = await sql`select public.start_category_quiz(${session.userId}::uuid, ${categoryId}::uuid) as payload`;
    payload = (rows[0]?.payload ?? null) as QuizPayload | null;
  } catch (e) {
    errorMessage = (e as Error).message ?? "";
  }

  if (!payload) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Impossible de lancer ce thème">
          <p>{readableError(errorMessage)}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/themes" variant="secondary" size="sm">Retour aux thèmes</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const meta = payload.meta as { name?: string; icon?: string; question_count?: number };

  return (
    <QuizRunner
      kind="category"
      payload={payload}
      title={meta.name ? `${meta.icon ? meta.icon + " " : ""}${meta.name}` : "Quiz par thème"}
      subtitle={`${payload.questions.length} questions · 20 s par question`}
      perQuestionSeconds={20}
      backHref="/themes"
      backLabel="Thèmes"
    />
  );
}
