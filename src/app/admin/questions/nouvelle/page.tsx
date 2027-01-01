import Link from "next/link";
import { getSql } from "@/lib/db";
import { QuestionForm } from "@/components/admin/forms";
import { EmptyState } from "@/components/ui";

export const metadata = { title: "Nouvelle question" };

export default async function NewQuestionPage() {
  const sql = getSql();
  const [levels, categories] = await Promise.all([
    sql`select id, name from public.levels order by sort_order`,
    sql`select id, name from public.categories order by sort_order`,
  ]);
  const levelOptions = levels as unknown as { id: string; name: string }[];
  const categoryOptions = categories as unknown as { id: string; name: string }[];

  return (
    <div>
      <Link href="/admin/questions" className="text-sm text-ink-soft hover:text-ink">← Retour aux questions</Link>
      <h1 className="mt-3 font-display text-4xl leading-tight">Nouvelle question</h1>
      <p className="mt-2 text-sm text-ink-soft">La question est corrigée côté serveur : les joueurs ne voient jamais la bonne réponse avant validation.</p>

      <div className="mt-8 rounded-xl border border-line bg-surface p-6 sm:p-8">
        {levelOptions.length === 0 ? (
          <EmptyState title="Créez d'abord un niveau">
            Une question doit appartenir à un niveau.{" "}
            <Link href="/admin/niveaux" className="font-semibold underline decoration-accent underline-offset-4">Gérer les niveaux</Link>
          </EmptyState>
        ) : (
          <QuestionForm levels={levelOptions} categories={categoryOptions} />
        )}
      </div>
    </div>
  );
}
