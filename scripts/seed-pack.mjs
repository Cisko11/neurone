// Ajoute la banque de 100 questions « niveaux » et programme 30 défis quotidiens (30 jours à partir d'aujourd'hui).
// Idempotent : ignore une question déjà présente (même catégorie + même intitulé) et un défi déjà programmé pour la date.
// Usage : npm run seed-pack

import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { PACK, NEW_CATEGORIES } from "./pack-data.mjs";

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
const admin = createClient(url, key, { auth: { persistSession: false } });

async function must(promise, label) {
  const { data, error } = await promise;
  if (error) {
    console.error(`✗ ${label}: ${error.message}`);
    process.exit(1);
  }
  return data;
}

const DAY_MS = 86400000;
function parisDay(offset = 0) {
  return new Date(Date.now() + offset * DAY_MS).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
}

// Niveau -> clé l1..l4
const LEVEL_KEY = {
  "Les fondations": "l1",
  "Terres et peuples": "l2",
  "Sciences et idées": "l3",
  "L'esprit encyclopédique": "l4",
};
// Catégorie (libellé de la banque) -> slug
const CAT_SLUG = {
  "Sénégal": "senegal",
  "Afrique": "afrique",
  "Géographie": "geographie",
  "Sciences": "sciences",
  "Chimie": "chimie",
  "Animaux": "animaux",
  "Football": "football",
  "Technologie": "technologie",
  "Cinéma": "cinema",
  "Mythologie": "mythologie",
  "Musique": "musique",
  "Histoire": "histoire",
  "Sport & Société": "societe",
  "Arts & Lettres": "arts",
  "Économie": "economie",
};

async function main() {
  // ---------- 1) Niveaux ----------
  const levels = await must(admin.from("levels").select("id, sort_order").order("sort_order"), "levels");
  const levelIds = {};
  for (const l of levels) levelIds[`l${l.sort_order}`] = l.id;
  if (!levelIds.l1) throw new Error("Niveaux introuvables : lancez d'abord npm run seed.");

  // ---------- 2) Catégories ----------
  let cats = await must(admin.from("categories").select("id, slug, name"), "categories");
  for (const c of NEW_CATEGORIES) {
    if (cats.some((x) => x.slug === c.slug)) continue;
    await must(
      admin.from("categories").insert({
        slug: c.slug,
        name: c.name,
        description: c.description,
        icon: c.icon,
        color: c.color,
        sort_order: c.sort,
        is_active: true,
      }),
      `insert category ${c.name}`,
    );
    console.log(`+ Catégorie « ${c.name} » créée.`);
  }
  cats = await must(admin.from("categories").select("id, slug, name"), "categories");
  const catIdBySlug = new Map(cats.map((c) => [c.slug, c.id]));
  const catNameBySlug = new Map(cats.map((c) => [c.slug, c.name]));

  for (const item of PACK) {
    if (!(item.categorie in CAT_SLUG)) throw new Error(`Catégorie inconnue pour la question ${item.id}: ${item.categorie}`);
    if (!item.options.includes(item.reponse)) throw new Error(`Bonne réponse absente des options (question ${item.id}).`);
  }

  // ---------- 3) Questions ----------
  let inserted = 0;
  let skipped = 0;
  for (const item of PACK) {
    const slug = CAT_SLUG[item.categorie];
    const catId = catIdBySlug.get(slug);
    const levelId = levelIds[LEVEL_KEY[item.niveau]];
    if (!catId) throw new Error(`Catégorie introuvable en base : ${slug}`);
    if (!levelId) throw new Error(`Niveau introuvable : ${item.niveau}`);

    const { data: existing } = await admin
      .from("questions")
      .select("id")
      .eq("category_id", catId)
      .eq("prompt", item.question)
      .limit(1)
      .maybeSingle();
    if (existing) {
      skipped++;
      continue;
    }

    const row = await must(
      admin
        .from("questions")
        .insert({
          level_id: levelId,
          category_id: catId,
          prompt: item.question,
          explanation: item.explication,
          difficulty: Math.min(5, Math.max(1, Number(item.difficulte) || 1)),
          is_active: true,
        })
        .select("id")
        .single(),
      `insert question #${item.id}`,
    );
    await must(
      admin.from("question_options").insert(
        item.options.map((label, i) => ({
          question_id: row.id,
          label,
          is_correct: label === item.reponse,
          sort_order: i,
        })),
      ),
      `insert options #${item.id}`,
    );
    inserted++;
  }
  console.log(`Questions : ${inserted} ajoutée(s), ${skipped} déjà présente(s).`);

  // ---------- 4) 30 défis quotidiens sur 30 jours ----------
  // Rotation sur les catégories qui ont au moins une question active.
  const { data: allQ } = await admin.from("questions").select("category_id").eq("is_active", true);
  const activeCount = new Map();
  for (const q of allQ ?? []) {
    if (q.category_id) activeCount.set(q.category_id, (activeCount.get(q.category_id) ?? 0) + 1);
  }
  const rotation = [...catIdBySlug.entries()]
    .filter(([, id]) => (activeCount.get(id) ?? 0) > 0)
    .map(([slug, id]) => ({ slug, id, name: catNameBySlug.get(slug), count: activeCount.get(id) ?? 0 }));

  let created = 0;
  let kept = 0;
  for (let d = 0; d < 30; d++) {
    const day = parisDay(d);
    const { data: existing } = await admin.from("daily_challenges").select("id").eq("day", day).maybeSingle();
    if (existing) {
      kept++;
      continue;
    }
    const cat = rotation[d % rotation.length];
    const questionCount = Math.min(5, cat.count);
    await must(
      admin.from("daily_challenges").insert({
        day,
        title: `Défi du jour · ${cat.name}`,
        description: `${questionCount} questions de ${cat.name} à relever aujourd'hui depuis tous les niveaux.`,
        level_id: null,
        category_id: cat.id,
        question_count: questionCount,
        points_reward: 30,
        is_active: true,
      }),
      `insert challenge ${day}`,
    );
    created++;
  }
  console.log(`Défis quotidiens : ${created} créé(s), ${kept} déjà programmé(s) (30 jours à partir de ${parisDay(0)}).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
