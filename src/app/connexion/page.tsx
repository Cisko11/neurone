import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/lib/actions/auth";
import { Form } from "@/components/form";
import { Field, Input } from "@/components/ui";
import { getSessionProfile } from "@/lib/data";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: PageProps<"/connexion">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/";
  const session = await getSessionProfile();
  if (session) redirect(next);

  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-20">
      <div>
        <p className="label-mono text-accent">Connexion</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
          Retrouvez votre progression.
        </h1>
        <p className="mt-4 max-w-md text-ink-soft">
          Vos points, vos niveaux débloqués et votre indice de raisonnement vous attendent.
        </p>
      </div>
      <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
        <Form action={login} submitLabel="Se connecter" pendingLabel="Connexion…">
          <input type="hidden" name="next" value={next} />
          <Field label="E-mail">
            <Input name="email" type="email" required autoComplete="email" placeholder="vous@exemple.fr" />
          </Field>
          <Field label="Mot de passe">
            <Input name="password" type="password" required autoComplete="current-password" />
          </Field>
        </Form>
        <p className="mt-6 text-sm text-ink-soft">
          Pas encore de compte ?{" "}
          <Link href="/inscription" className="font-semibold text-ink underline decoration-accent underline-offset-4">
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  );
}
