"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;

export async function updateProfile(_prev: { error?: string; success?: string } | null, formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const displayName = String(formData.get("display_name") ?? "").trim();
  if (!USERNAME_RE.test(username))
    return { error: "Le pseudo doit contenir 3 à 24 caractères (lettres, chiffres, _)." };
  if (displayName.length > 40) return { error: "Le nom affiché est limité à 40 caractères." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expirée. Reconnectez-vous." };

  const { error } = await supabase
    .from("profiles")
    .update({ username, display_name: displayName || username })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23505") return { error: "Ce pseudo est déjà pris." };
    return { error: "Mise à jour impossible : " + error.message };
  }
  revalidatePath("/profil");
  revalidatePath("/", "layout");
  return { success: "Profil mis à jour." };
}
