import { createClient } from "@/lib/supabase/server";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Test de raisonnement" };

export default async function PlayTestPage({ params }: PageProps<"/tests/[testId]">) {
  const { testId } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_reasoning_test", { p_test_id: testId });

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Impossible de lancer ce test">
          <p>{readableError(error?.message ?? "")}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/raisonnement" variant="secondary" size="sm">Retour aux tests</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const payload = data as QuizPayload;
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
