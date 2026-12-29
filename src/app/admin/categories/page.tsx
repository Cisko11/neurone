import { createClient } from "@/lib/supabase/server";
import { CategoryForm } from "@/components/admin/forms";
import { ConfirmButton } from "@/components/buttons";
import { deleteCategory } from "@/lib/actions/admin";
import { EmptyState } from "@/components/ui";
import type { Category } from "@/lib/types";

export const metadata = { title: "Catégories" };

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, slug, name, description, icon, image_url, color, sort_order, is_active")
    .order("sort_order")
    .order("name");
  const categories = (data ?? []) as Category[];

  return (
    <div>
      <p className="label-mono text-ink-soft">Contenu</p>
      <h1 className="mt-2 font-display text-4xl leading-tight">Catégories</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Les catégories regroupent les questions par thème. Modifiez leur description, leur visuel et leur ordre d&apos;affichage.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <section className="rounded-xl border border-ink bg-surface p-6 lg:sticky lg:top-24 lg:self-start">
          <h2 className="font-display text-2xl">Nouvelle catégorie</h2>
          <div className="mt-4">
            <CategoryForm />
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl">Catégories existantes ({categories.length})</h2>
          {categories.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="Aucune catégorie">Créez un premier thème avec le formulaire ci-contre.</EmptyState>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {categories.map((c) => (
                <li key={c.id} className="rounded-xl border border-line bg-surface">
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg"
                        style={{ backgroundColor: c.color + "22", color: c.color }}
                      >
                        {c.icon || c.name.slice(0, 1)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{c.name}</span>
                        <span className="block truncate text-xs text-ink-soft">
                          /{c.slug} · ordre {c.sort_order} · {c.is_active ? "active" : "masquée"}
                        </span>
                      </span>
                      <span className="text-xs font-semibold text-ink-soft group-open:hidden">Modifier</span>
                      <span className="hidden text-xs font-semibold text-ink-soft group-open:inline">Fermer</span>
                    </summary>
                    <div className="border-t border-line p-4">
                      <CategoryForm category={c} />
                      <div className="mt-4 border-t border-line pt-4">
                        <ConfirmButton
                          action={deleteCategory}
                          label="Supprimer cette catégorie"
                          confirmMessage="Supprimer cette catégorie ? Les questions liées resteront, mais sans catégorie."
                        >
                          <input type="hidden" name="id" value={c.id} />
                        </ConfirmButton>
                      </div>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
