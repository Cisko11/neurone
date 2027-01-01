"use server";

import { revalidatePath } from "next/cache";
import { getSql } from "@/lib/db";
import { getSession } from "@/lib/auth";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;

export async function updateProfile(_prev: { error?: string; success?: string } | null, formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const displayName = String(formData.get("display_name") ?? "").trim();
  if (!USERNAME_RE.test(username))
    return { error: "Le pseudo doit contenir 3 à 24 caractères (lettres, chiffres, _)." };
  if (displayName.length > 40) return { error: "Le nom affiché est limité à 40 caractères." };

  const session = await getSession();
  if (!session) return { error: "Session expirée. Reconnectez-vous." };

  const sql = getSql();
  try {
    await sql`
      update public.profiles
      set username = ${username}, display_name = ${displayName || username}, updated_at = now()
      where id = ${session.userId}::uuid`;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { error: "Ce pseudo est déjà pris." };
    return { error: "Mise à jour impossible. Réessayez." };
  }
  revalidatePath("/profil");
  revalidatePath("/", "layout");
  return { success: "Profil mis à jour." };
}
