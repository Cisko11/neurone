// Crée (ou promeut) un compte administrateur avec la clé secrète Supabase.
// Usage :
//   npm run create-admin -- --email admin@exemple.fr --password "MotDePasseSolide" --username admin
// La clé SUPABASE_SECRET_KEY est lue dans .env.local et n'est jamais affichée.

import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}
loadEnv();

const args = process.argv.slice(2);
function arg(name) {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

const email = arg("email");
const password = arg("password");
const username = (arg("username") || "admin").replace(/[^a-zA-Z0-9_]/g, "") || "admin";

if (!email || !password) {
  console.error('Usage : npm run create-admin -- --email admin@exemple.fr --password "MotDePasseSolide" --username admin');
  process.exit(1);
}
if (password.length < 8) {
  console.error("Le mot de passe doit contenir au moins 8 caractères.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY sont requis dans .env.local.");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

let userId = null;
const { data: list, error: listError } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (listError) {
  console.error("Impossible de lister les utilisateurs :", listError.message);
  process.exit(1);
}
const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());

if (existing) {
  userId = existing.id;
  const { error } = await supabase.auth.admin.updateUserById(userId, {
    password,
    email_confirm: true,
    user_metadata: { ...existing.user_metadata, username: existing.user_metadata?.username || username },
  });
  if (error) {
    console.error("Mise à jour du compte impossible :", error.message);
    process.exit(1);
  }
  console.log("→ Compte existant mis à jour (mot de passe réinitialisé).");
} else {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username, display_name: "Administrateur" },
  });
  if (error || !data.user) {
    console.error("Création du compte impossible :", error?.message);
    process.exit(1);
  }
  userId = data.user.id;
  console.log("→ Compte créé.");
}

// Le déclencheur crée le profil. On s'assure ensuite que le rôle est « admin ».
const { data: profile, error: profileError } = await supabase
  .from("profiles")
  .update({ role: "admin" })
  .eq("id", userId)
  .select("id, username, role")
  .maybeSingle();
if (profileError || !profile) {
  console.error("Rôle admin non appliqué :", profileError?.message || "profil introuvable");
  process.exit(1);
}

console.log(`✓ Compte administrateur prêt : ${email} (pseudo @${profile.username}).`);
