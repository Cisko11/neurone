import Link from "next/link";
import { notFound } from "next/navigation";
import { getSql } from "@/lib/db";
import { QuestionForm } from "@/components/admin/forms";
import { ConfirmButton } from "@/components/buttons";
import { deleteQuestion } from "@/lib/actions/admin";

export const metadata = { title: "Modifier une question" };

export default async function EditQuestionPage({ params }: PageProps<"/admin/questions/[id]">) {
  const { id } = await params;
  const sql = getSql();
  const [qRows, levels, categories, options] = await Promise.all([
    sql`select id, level_id, category_id, prompt, explanation, image_url, difficulty, is_active from public.questions where id = ${id}::uuid limit 1`,
    sql`select id, name from public.levels order by sort_order`,
    sql`select id, name from public.categories order by sort_order`,
    sql`select label, is_correct, sort_order from public.question_options where question_id = ${id}::uuid order by sort_order`,
  ]);
  const question = qRows[0] as
    | {
        id: string;
        level_id: string;
        category_id: string | null;
        prompt: string;
        explanation: string | null;
        image_url: string | null;
        difficulty: number;
        is_active: boolean;
      }
    | undefined;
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
          options={options.map((o) => ({ label: o.label as string, is_correct: o.is_correct as boolean }))}
          levels={levels as unknown as { id: string; name: string }[]}
          categories={categories as unknown as { id: string; name: string }[]}
        />
      </div>
    </div>
  );
}
