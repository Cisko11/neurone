import Link from "next/link";
import { redirect } from "next/navigation";
import { signup } from "@/lib/actions/auth";
import { Form } from "@/components/form";
import { Field, Input } from "@/components/ui";
import { getSessionProfile } from "@/lib/data";

export const metadata = { title: "Inscription" };

export default async function SignupPage() {
  const session = await getSessionProfile();
  if (session) redirect("/profil");

  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-20">
      <div>
        <p className="label-mono text-accent">Inscription</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
          Ouvrez votre carnet d&apos;entraînement.
        </h1>
        <p className="mt-4 max-w-md text-ink-soft">
          Un pseudo, un e-mail, un mot de passe. Vous pourrez suivre vos points et grimper au classement.
        </p>
        <ul className="mt-8 space-y-2 text-sm text-ink-soft">
          <li>— Niveaux de culture générale débloquables</li>
          <li>— Tests de raisonnement chronométrés</li>
          <li>— Défi quotidien et classement</li>
        </ul>
      </div>
      <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
        <Form action={signup} submitLabel="Créer mon compte" pendingLabel="Création…">
          <Field label="Pseudo">
            <Input name="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" placeholder="ex. marie_curieuse" />
          </Field>
          <Field label="Nom affiché" hint="Optionnel. Utilisé dans le classement.">
            <Input name="display_name" maxLength={40} placeholder="Marie" />
          </Field>
          <Field label="E-mail">
            <Input name="email" type="email" required autoComplete="email" placeholder="vous@exemple.fr" />
          </Field>
          <Field label="Mot de passe" hint="8 caractères minimum.">
            <Input name="password" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
        </Form>
        <p className="mt-6 text-sm text-ink-soft">
          Déjà inscrit ?{" "}
          <Link href="/connexion" className="font-semibold text-ink underline decoration-accent underline-offset-4">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
