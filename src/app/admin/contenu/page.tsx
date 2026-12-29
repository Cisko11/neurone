import { createClient } from "@/lib/supabase/server";
import { Form } from "@/components/form";
import { saveContent, saveScoring } from "@/lib/actions/admin";
import { Field, Input, Textarea } from "@/components/ui";

export const metadata = { title: "Textes et paramètres" };

const GROUPS: { prefix: string; title: string }[] = [
  { prefix: "home.", title: "Page d'accueil" },
  { prefix: "culture.", title: "Page culture générale" },
  { prefix: "reasoning.", title: "Page raisonnement" },
  { prefix: "grades.", title: "Appréciations des résultats" },
  { prefix: "footer.", title: "Pied de page" },
];

export default async function AdminContentPage() {
  const supabase = await createClient();
  const [{ data: contentRows }, { data: scoringRow }] = await Promise.all([
    supabase.from("site_content").select("key, value, label").order("key"),
    supabase.from("game_settings").select("value").eq("key", "scoring").maybeSingle(),
  ]);
  const rows = (contentRows ?? []) as { key: string; value: string; label: string | null }[];
  const ppc = Number((scoringRow?.value as { points_per_correct?: number } | null)?.points_per_correct ?? 10);

  const grouped = GROUPS.map((g) => ({ ...g, items: rows.filter((r) => r.key.startsWith(g.prefix)) }));
  const known = new Set(rows.filter((r) => GROUPS.some((g) => r.key.startsWith(g.prefix))).map((r) => r.key));
  const others = rows.filter((r) => !known.has(r.key));

  return (
    <div>
      <p className="label-mono text-ink-soft">Général</p>
      <h1 className="mt-2 font-display text-4xl leading-tight">Textes &amp; paramètres</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Modifiez les textes éditoriaux affichés dans l&apos;application et le barème des points. Ces valeurs sont stockées dans
        Supabase et lues à chaque affichage.
      </p>

      <section className="mt-8 rounded-xl border border-ink bg-surface p-6">
        <h2 className="font-display text-2xl">Paramètres du jeu</h2>
        <div className="mt-4 max-w-sm">
          <Form action={saveScoring} submitLabel="Enregistrer le barème" size="sm">
            <Field label="Points par bonne réponse" hint="Utilisé pour tous les quiz (culture générale et défi quotidien).">
              <Input name="points_per_correct" type="number" min={0} max={1000} defaultValue={ppc} />
            </Field>
            <p className="text-xs text-ink-soft">
              Rappel : un niveau réussi ajoute aussi sa récompense définie dans « Niveaux ». Un test de raisonnement ajoute
              les points de chaque exercice.
            </p>
          </Form>
        </div>
      </section>

      <Form action={saveContent} submitLabel="Enregistrer tous les textes" className="mt-10 space-y-8" pendingLabel="Enregistrement…">
        {[...grouped, { prefix: "other", title: "Autres textes", items: others }]
          .filter((g) => g.items.length > 0)
          .map((g) => (
            <section key={g.title} className="rounded-xl border border-line bg-surface p-6">
              <h2 className="font-display text-2xl">{g.title}</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {g.items.map((item) => (
                  <Field key={item.key} label={item.label || item.key} hint={item.key} className={item.key.endsWith("subtitle") || item.key.endsWith("desc") || item.key === "home.title" ? "md:col-span-2" : undefined}>
                    {item.value.length > 90 || item.key.endsWith("subtitle") || item.key.endsWith("desc") ? (
                      <Textarea name={item.key} defaultValue={item.value} />
                    ) : (
                      <Input name={item.key} defaultValue={item.value} />
                    )}
                  </Field>
                ))}
              </div>
            </section>
          ))}
      </Form>
    </div>
  );
}
