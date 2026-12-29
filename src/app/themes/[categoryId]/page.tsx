import { createClient } from "@/lib/supabase/server";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Quiz par thème" };

export default async function PlayThemePage({ params }: PageProps<"/themes/[categoryId]">) {
  const { categoryId } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_category_quiz", { p_category_id: categoryId });

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Impossible de lancer ce thème">
          <p>{readableError(error?.message ?? "")}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/themes" variant="secondary" size="sm">
              Retour aux thèmes
            </ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const payload = data as QuizPayload;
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
