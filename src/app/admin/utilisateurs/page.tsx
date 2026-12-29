import { Search, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/data";
import { Form } from "@/components/form";
import { ConfirmButton } from "@/components/buttons";
import { resetUserProgress, setUserRole } from "@/lib/actions/admin";
import { Badge, EmptyState, inputClass, formatDate } from "@/components/ui";

export const metadata = { title: "Utilisateurs" };

type UserRow = {
  id: string;
  username: string;
  display_name: string | null;
  role: string;
  total_points: number;
  created_at: string;
};

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/utilisateurs">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const supabase = await createClient();
  const session = await getSessionProfile();

  let query = supabase
    .from("profiles")
    .select("id, username, display_name, role, total_points, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (q) query = query.or(`username.ilike.%${q}%,display_name.ilike.%${q}%`);
  const { data } = await query;
  const users = (data ?? []) as UserRow[];

  const [{ data: progressRows }, { data: gameRows }, { data: testRows }] = await Promise.all([
    supabase.from("level_progress").select("user_id, passed"),
    supabase.from("game_attempts").select("user_id"),
    supabase.from("test_attempts").select("user_id, performance_index"),
  ]);

  const passedMap = new Map<string, number>();
  for (const p of progressRows ?? []) if (p.passed) passedMap.set(p.user_id, (passedMap.get(p.user_id) ?? 0) + 1);
  const gamesMap = new Map<string, number>();
  for (const g of gameRows ?? []) gamesMap.set(g.user_id, (gamesMap.get(g.user_id) ?? 0) + 1);
  const bestMap = new Map<string, number>();
  const testCount = new Map<string, number>();
  for (const t of testRows ?? []) {
    bestMap.set(t.user_id, Math.max(bestMap.get(t.user_id) ?? 0, Number(t.performance_index)));
    testCount.set(t.user_id, (testCount.get(t.user_id) ?? 0) + 1);
  }

  const adminCount = users.filter((u) => u.role === "admin").length;

  return (
    <div>
      <p className="label-mono text-ink-soft">Communauté</p>
      <h1 className="mt-2 font-display text-4xl leading-tight">Utilisateurs</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Consultez les comptes et leurs statistiques. Accordez ou retirez le rôle administrateur. Réinitialisez la progression
        d&apos;un joueur pour le remettre à zéro dans le classement.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <form className="relative flex-1 min-w-56" action="/admin/utilisateurs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input name="q" defaultValue={q} placeholder="Rechercher un pseudo…" className={`${inputClass} pl-9`} />
        </form>
        <span className="font-mono text-xs text-ink-soft">
          {users.length} compte(s) affiché(s) · {adminCount} admin(s)
        </span>
      </div>

      {users.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="Aucun utilisateur">Aucun compte ne correspond à cette recherche.</EmptyState>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {users.map((u) => (
            <li key={u.id} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{u.display_name || u.username}</span>
                    <span className="font-mono text-xs text-ink-soft">@{u.username}</span>
                    {u.role === "admin" ? (
                      <Badge tone="accent"><ShieldCheck className="h-3 w-3" /> Administrateur</Badge>
                    ) : (
                      <Badge>Utilisateur</Badge>
                    )}
                    {u.id === session?.userId && <Badge tone="teal">Vous</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">Inscrit le {formatDate(u.created_at)}</p>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-ink-soft">
                  <span><strong className="text-ink">{u.total_points}</strong> pts</span>
                  <span><strong className="text-ink">{passedMap.get(u.id) ?? 0}</strong> niveau(x)</span>
                  <span><strong className="text-ink">{gamesMap.get(u.id) ?? 0}</strong> quiz</span>
                  <span>
                    <strong className="text-ink">{testCount.get(u.id) ?? 0}</strong> test(s)
                    {testCount.get(u.id) ? ` · meilleur ${(bestMap.get(u.id) ?? 0).toFixed(0)}/100` : ""}
                  </span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-line pt-4">
                <Form
                  action={setUserRole}
                  submitLabel={u.role === "admin" ? "Rétrograder" : "Promouvoir admin"}
                  size="sm"
                  variant="secondary"
                  className="flex flex-wrap items-end gap-2 space-y-0"
                >
                  <input type="hidden" name="user_id" value={u.id} />
                  <input type="hidden" name="role" value={u.role === "admin" ? "user" : "admin"} />
                </Form>
                <ConfirmButton
                  action={resetUserProgress}
                  label="Réinitialiser la progression"
                  confirmMessage={`Réinitialiser les points, niveaux et historique de @${u.username} ?`}
                >
                  <input type="hidden" name="user_id" value={u.id} />
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
