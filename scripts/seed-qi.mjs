// Ajoute (ou recrée) le test de QI, sans toucher au reste du contenu.
// Usage : npm run seed-qi

import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { QI_TEST } from "./qi-data.mjs";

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

async function main() {
  // Un seul test de QI : on retire l'ancien s'il existe (les exercices suivent en cascade).
  await must(supabase.from("reasoning_tests").delete().eq("score_mode", "iq"), "delete ancien test de QI");

  const test = await must(
    supabase
      .from("reasoning_tests")
      .insert({
        title: QI_TEST.title,
        description: QI_TEST.description,
        difficulty: QI_TEST.difficulty,
        duration_seconds: QI_TEST.duration,
        sort_order: QI_TEST.sort,
        score_mode: "iq",
        is_active: true,
      })
      .select("id")
      .single(),
    "insert test de QI",
  );

  let count = 0;
  for (let i = 0; i < QI_TEST.exercises.length; i++) {
    const ex = QI_TEST.exercises[i];
    const row = await must(
      supabase
        .from("reasoning_exercises")
        .insert({ test_id: test.id, prompt: ex.prompt, explanation: ex.explanation, points: 10, sort_order: i + 1 })
        .select("id")
        .single(),
      "insert exercice QI",
    );
    await must(
      supabase.from("reasoning_options").insert(ex.options.map((label, j) => ({ exercise_id: row.id, label, is_correct: j === 0, sort_order: j }))),
      "insert options QI",
    );
    count++;
  }
  console.log(`✓ Test de QI prêt : ${count} questions.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
