import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { QuestionForm } from "@/components/admin/forms";
import { ConfirmButton } from "@/components/buttons";
import { deleteQuestion } from "@/lib/actions/admin";

export const metadata = { title: "Modifier une question" };

export default async function EditQuestionPage({ params }: PageProps<"/admin/questions/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: question }, { data: levels }, { data: categories }, { data: options }] = await Promise.all([
    supabase
      .from("questions")
      .select("id, level_id, category_id, prompt, explanation, image_url, difficulty, is_active")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("levels").select("id, name").order("sort_order"),
    supabase.from("categories").select("id, name").order("sort_order"),
    supabase.from("admin_question_options").select("label, is_correct, sort_order").eq("question_id", id).order("sort_order"),
  ]);

  if (!question) notFound();

  return (
    <div>
      <Link href="/admin/questions" className="text-sm text-ink-soft hover:text-ink">← Retour aux questions</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-mono text-ink-soft">Modifier</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">Question</h1>
        </div>
        <ConfirmButton
          action={deleteQuestion}
          label="Supprimer la question"
          confirmMessage="Supprimer cette question et ses propositions ? Cette action est définitive."
        >
          <input type="hidden" name="id" value={question.id} />
        </ConfirmButton>
      </div>

      <div className="mt-8 rounded-xl border border-line bg-surface p-6 sm:p-8">
        <QuestionForm
          question={question}
          options={(options ?? []).map((o) => ({ label: o.label, is_correct: o.is_correct }))}
          levels={levels ?? []}
          categories={categories ?? []}
        />
      </div>
    </div>
  );
}
