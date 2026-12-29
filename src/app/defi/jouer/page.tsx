import { createClient } from "@/lib/supabase/server";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Défi du jour" };

export default async function PlayDailyPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_daily_challenge");

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Défi indisponible">
          <p>{readableError(error?.message ?? "")}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/defi" variant="secondary" size="sm">Retour</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const payload = data as QuizPayload;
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
