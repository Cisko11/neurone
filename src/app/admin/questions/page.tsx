import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ConfirmButton } from "@/components/buttons";
import { deleteQuestion, toggleQuestion } from "@/lib/actions/admin";
import { Badge, ButtonLink, EmptyState, inputClass } from "@/components/ui";
import type { Question } from "@/lib/types";

export const metadata = { title: "Questions" };

export default async function AdminQuestionsPage({ searchParams }: PageProps<"/admin/questions">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const levelFilter = typeof sp.level === "string" ? sp.level : "";
  const ok = sp.ok === "1";

  const supabase = await createClient();
  const [{ data: levels }, { data: categories }] = await Promise.all([
    supabase.from("levels").select("id, name").order("sort_order"),
    supabase.from("categories").select("id, name"),
  ]);
  const levelNames = new Map((levels ?? []).map((l) => [l.id, l.name]));
  const catNames = new Map((categories ?? []).map((c) => [c.id, c.name]));

  let query = supabase
    .from("questions")
    .select("id, level_id, category_id, prompt, explanation, image_url, difficulty, is_active")
    .order("created_at", { ascending: false })
    .limit(100);
  if (q) query = query.ilike("prompt", `%${q}%`);
  if (levelFilter) query = query.eq("level_id", levelFilter);
  const { data } = await query;
  const questions = (data ?? []) as Question[];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-mono text-ink-soft">Contenu</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">Questions</h1>
          <p className="mt-2 text-sm text-ink-soft">Ajoutez, modifiez, activez ou supprimez les questions de culture générale.</p>
        </div>
        <ButtonLink href="/admin/questions/nouvelle">
          <Plus className="h-4 w-4" /> Nouvelle question
        </ButtonLink>
      </div>

      {ok && (
        <p className="mt-5 rounded-md border border-teal/40 bg-teal/5 px-3 py-2 text-sm text-teal">
          Question enregistrée.
        </p>
      )}

      <form className="mt-6 flex flex-wrap gap-2" action="/admin/questions">
        <div className="relative flex-1 min-w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input name="q" defaultValue={q} placeholder="Rechercher un intitulé…" className={`${inputClass} pl-9`} />
        </div>
        <select name="level" defaultValue={levelFilter} className={`${inputClass} w-auto`}>
          <option value="">Tous les niveaux</option>
          {(levels ?? []).map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
        <button type="submit" className="rounded-full border border-ink px-4 py-2 text-sm font-semibold hover:bg-ink hover:text-paper transition-colors">
          Filtrer
        </button>
      </form>

      {questions.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="Aucune question">
            {q || levelFilter ? "Aucun résultat pour ces filtres." : "Créez votre première question pour lancer le jeu."}
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
          <ul className="divide-y divide-line">
            {questions.map((question) => (
              <li key={question.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium">{question.prompt}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <span className="font-mono">{levelNames.get(question.level_id) ?? "Niveau supprimé"}</span>
                    <span>·</span>
                    <span>{question.category_id ? catNames.get(question.category_id) ?? "Catégorie" : "Sans catégorie"}</span>
                    <span>·</span>
                    <span>Difficulté {question.difficulty}/5</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {question.is_active ? <Badge tone="teal">Active</Badge> : <Badge>Inactive</Badge>}
                  <form action={toggleQuestion}>
                    <input type="hidden" name="id" value={question.id} />
                    <input type="hidden" name="next" value={question.is_active ? "false" : "true"} />
                    <button type="submit" className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:border-ink transition-colors">
                      {question.is_active ? "Désactiver" : "Activer"}
                    </button>
                  </form>
                  <Link href={`/admin/questions/${question.id}`} className="rounded-full border border-ink px-3 py-1.5 text-xs font-semibold hover:bg-ink hover:text-paper transition-colors">
                    Modifier
                  </Link>
                  <ConfirmButton
                    action={deleteQuestion}
                    label="Supprimer"
                    confirmMessage="Supprimer cette question et ses propositions ? Cette action est définitive."
                  >
                    <input type="hidden" name="id" value={question.id} />
                  </ConfirmButton>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 text-xs text-ink-soft">Affichage limité aux 100 premières questions correspondant aux filtres.</p>
    </div>
  );
}
