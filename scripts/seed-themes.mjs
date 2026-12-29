// Ajoute les quiz de niche (thèmes) et ajuste la durée des tests, sans effacer le contenu existant.
// Usage : npm run seed-themes

import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { THEMES } from "./themes-data.mjs";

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

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY sont requis dans .env.local.");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

async function must(promise, label) {
  const { data, error } = await promise;
  if (error) {
    console.error(`✗ ${label}: ${error.message}`);
    process.exit(1);
  }
  return data;
}

const TESTS = [
  { title: "Logique et suites", duration: 240, description: "Suites numériques, déductions et syllogismes. Quatre minutes, sans calculatrice inutile." },
  { title: "Calcul et proportions", duration: 300, description: "Pourcentages, vitesses, probabilités et moyennes. Cinq minutes, papier autorisé." },
];

async function main() {
  const levels = await must(supabase.from("levels").select("id, sort_order").order("sort_order"), "levels");
  const levelIds = {};
  for (const l of levels) levelIds[`l${l.sort_order}`] = l.id;
  if (!levelIds.l1) throw new Error("Niveaux introuvables : lancez d'abord npm run seed.");

  let catCount = 0;
  let qCount = 0;

  for (const theme of THEMES) {
    let { data: existing } = await supabase.from("categories").select("id").eq("slug", theme.slug).maybeSingle();
    if (!existing) {
      existing = await must(
        supabase
          .from("categories")
          .insert({
            slug: theme.slug,
            name: theme.name,
            description: theme.description,
            icon: theme.icon,
            color: theme.color,
            sort_order: theme.sort,
            is_active: true,
          })
          .select("id")
          .single(),
        `insert category ${theme.name}`,
      );
      catCount++;
    }
    const catId = existing.id;

    const { count } = await supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("category_id", catId);
    if ((count ?? 0) > 0) {
      console.log(`· ${theme.name} : ${count} question(s) déjà présentes, ignoré.`);
      continue;
    }

    for (const q of theme.questions) {
      const row = await must(
        supabase
          .from("questions")
          .insert({
            level_id: levelIds[q.level] ?? levelIds.l1,
            category_id: catId,
            prompt: q.prompt,
            explanation: q.explanation,
            difficulty: q.level === "l1" ? 1 : 2,
            is_active: true,
          })
          .select("id")
          .single(),
        `insert question ${theme.name}`,
      );
      await must(
        supabase
          .from("question_options")
          .insert(q.options.map((label, i) => ({ question_id: row.id, label, is_correct: i === 0, sort_order: i }))),
        "insert options",
      );
      qCount++;
    }
  }

  for (const t of TESTS) {
    await must(
      supabase.from("reasoning_tests").update({ duration_seconds: t.duration, description: t.description }).eq("title", t.title),
      `update test ${t.title}`,
    );
  }

  console.log(`✓ Terminé : ${catCount} nouvelle(s) catégorie(s), ${qCount} question(s), durées des tests mises à jour.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
