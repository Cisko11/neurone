import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { QuestionForm } from "@/components/admin/forms";
import { EmptyState } from "@/components/ui";

export const metadata = { title: "Nouvelle question" };

export default async function NewQuestionPage() {
  const supabase = await createClient();
  const [{ data: levels }, { data: categories }] = await Promise.all([
    supabase.from("levels").select("id, name").order("sort_order"),
    supabase.from("categories").select("id, name").order("sort_order"),
  ]);

  return (
    <div>
      <Link href="/admin/questions" className="text-sm text-ink-soft hover:text-ink">← Retour aux questions</Link>
      <h1 className="mt-3 font-display text-4xl leading-tight">Nouvelle question</h1>
      <p className="mt-2 text-sm text-ink-soft">La question est corrigée côté serveur : les joueurs ne voient jamais la bonne réponse avant validation.</p>

      <div className="mt-8 rounded-xl border border-line bg-surface p-6 sm:p-8">
        {(levels ?? []).length === 0 ? (
          <EmptyState title="Créez d'abord un niveau">
            Une question doit appartenir à un niveau.{" "}
            <Link href="/admin/niveaux" className="font-semibold underline decoration-accent underline-offset-4">Gérer les niveaux</Link>
          </EmptyState>
        ) : (
          <QuestionForm levels={levels ?? []} categories={categories ?? []} />
        )}
      </div>
    </div>
  );
}
