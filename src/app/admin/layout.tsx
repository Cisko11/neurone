import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getSessionProfile } from "@/lib/data";
import { AdminNav } from "@/components/admin/nav";

export const metadata = { title: { default: "Administration", template: "%s · Admin Neurone" } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getSessionProfile();
  if (!session) redirect("/connexion?next=/admin");
  if (session.profile?.role !== "admin") redirect("/");

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 md:grid-cols-[220px_1fr] md:py-10">
      <aside className="md:sticky md:top-24 md:self-start">
        <div className="mb-4">
          <p className="label-mono text-accent">Espace admin</p>
          <p className="mt-1 text-sm text-ink-soft">Connecté en tant que @{session.profile.username}</p>
        </div>
        <AdminNav />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
