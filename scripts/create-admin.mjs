// Crée (ou promeut) un compte administrateur dans la base Neon de Neurone.
// Usage :
//   npm run create-admin -- --email admin@exemple.fr --password "MotDePasseSolide" --username admin
// La chaîne DATABASE_URL est lue dans .env.local et n'est jamais affichée.

import { readFileSync, existsSync } from "node:fs";
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";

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

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL est requis dans .env.local.");
  process.exit(1);
}

function hashPassword(pw) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pw, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

async function main() {
  const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();
  const hash = hashPassword(password);
  const existing = await client.query(`select id, username from public.profiles where lower(email) = lower($1)`, [email]);
  if (existing.rows.length > 0) {
    await client.query(`update public.profiles set password_hash = $1, role = 'admin', updated_at = now() where id = $2`, [
      hash,
      existing.rows[0].id,
    ]);
    console.log(`✓ Compte existant mis à jour : ${email} (pseudo @${existing.rows[0].username}, rôle admin).`);
  } else {
    const taken = await client.query(`select id from public.profiles where lower(username) = lower($1)`, [username]);
    const finalUsername = taken.rows.length > 0 ? `${username}_${Math.random().toString(36).slice(2, 6)}` : username;
    await client.query(
      `insert into public.profiles (email, password_hash, username, display_name, role) values ($1, $2, $3, 'Administrateur', 'admin')`,
      [email, hash, finalUsername],
    );
    console.log(`✓ Compte administrateur créé : ${email} (pseudo @${finalUsername}).`);
  }
  await client.end();
}

main().catch((e) => {
  console.error("Impossible de créer le compte :", e.message);
  process.exit(1);
});
