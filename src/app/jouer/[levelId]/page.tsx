import { createClient } from "@/lib/supabase/server";
import { readableError } from "@/lib/errors";
import { QuizRunner } from "@/components/quiz-runner";
import { ButtonLink, EmptyState } from "@/components/ui";
import type { QuizPayload } from "@/lib/types";

export const metadata = { title: "Quiz" };

export default async function PlayLevelPage({ params }: PageProps<"/jouer/[levelId]">) {
  const { levelId } = await params;
  const supabase = await createClient();
  const { data: level } = await supabase.from("levels").select("name, difficulty").eq("id", levelId).maybeSingle();

  const { data, error } = await supabase.rpc("start_level_quiz", { p_level_id: levelId });
  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <EmptyState title="Impossible de lancer ce niveau">
          <p>{readableError(error?.message ?? "")}</p>
          <div className="mt-6 flex justify-center">
            <ButtonLink href="/culture" variant="secondary" size="sm">Retour aux niveaux</ButtonLink>
          </div>
        </EmptyState>
      </div>
    );
  }

  const payload = data as QuizPayload;
  const meta = payload.meta as { name?: string; pass_score?: number; question_count?: number };

  return (
    <QuizRunner
      kind="level"
      payload={payload}
      title={meta.name ?? level?.name ?? "Culture générale"}
      subtitle={`Réussite à ${meta.pass_score ?? 70}% · ${payload.questions.length} questions`}
      backHref="/culture"
      backLabel="Culture générale"
    />
  );
}
