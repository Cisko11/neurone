import { createClient } from "@/lib/supabase/server";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Test de QI" };

export default async function PlayQiPage() {
  const supabase = await createClient();
  const { data: test } = await supabase
    .from("reasoning_tests")
    .select("id")
    .eq("score_mode", "iq")
    .eq("is_active", true)
    .order("sort_order")
    .limit(1)
    .maybeSingle();

  if (!test) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Test de QI indisponible">
          <p>Le test n&apos;est pas encore publié.</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/qi" variant="secondary" size="sm">
              Retour
            </ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const { data, error } = await supabase.rpc("start_reasoning_test", { p_test_id: test.id });

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Impossible de lancer le test de QI">
          <p>{readableError(error?.message ?? "")}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/qi" variant="secondary" size="sm">
              Retour
            </ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const payload = data as QuizPayload;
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
