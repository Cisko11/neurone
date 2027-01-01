"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSql } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;

function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function login(_prev: { error?: string } | null, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  if (!email || !password) return { error: "Renseignez votre e-mail et votre mot de passe." };

  const sql = getSql();
  const rows = await sql`select id, password_hash from public.profiles where lower(email) = lower(${email}) limit 1`;
  const row = rows[0];
  if (!row || !verifyPassword(password, row.password_hash as string)) {
    return { error: "E-mail ou mot de passe incorrect." };
  }

  await createSession(row.id as string);
  revalidatePath("/", "layout");
  redirect(next);
}

export async function signup(_prev: { error?: string; success?: string } | null, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const username = String(formData.get("username") ?? "").trim();
  const displayName = String(formData.get("display_name") ?? "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Adresse e-mail invalide." };
  if (!USERNAME_RE.test(username))
    return { error: "Le pseudo doit contenir 3 à 24 caractères (lettres, chiffres, _)." };
  if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères." };

  const sql = getSql();
  const existing = await sql`
    select email, username from public.profiles
    where lower(email) = lower(${email}) or lower(username) = lower(${username})
    limit 1`;
  if (existing[0]) {
    if ((existing[0].email as string).toLowerCase() === email.toLowerCase())
      return { error: "Un compte existe déjà avec cet e-mail." };
    return { error: "Ce pseudo est déjà pris." };
  }

  let userId: string;
  try {
    const rows = await sql`
      insert into public.profiles (email, password_hash, username, display_name)
      values (${email}, ${hashPassword(password)}, ${username}, ${displayName || username})
      returning id`;
    userId = rows[0].id as string;
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "23505") return { error: "Un compte existe déjà avec cet e-mail ou ce pseudo." };
    return { error: "Inscription impossible. Réessayez." };
  }

  await createSession(userId);
  revalidatePath("/", "layout");
  redirect("/profil?bienvenue=1");
}

export async function logout() {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}
