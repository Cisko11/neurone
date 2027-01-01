// Crée le schéma et remplit la base Neon de Neurone avec tout le contenu récupéré du code.
// Usage : npm run db:setup
// ATTENTION : vide le contenu (questions, niveaux, catégories, tests, défis, textes) et la progression liée.
// Les comptes ne sont pas supprimés ; deux comptes de recette sont créés s'ils n'existent pas.

import { readFileSync, existsSync } from "node:fs";
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";
import { CONTENT, CATEGORIES, LEVELS, QUESTIONS, TESTS } from "./content-data.mjs";
import { THEMES } from "./themes-data.mjs";
import { QI_TEST } from "./qi-data.mjs";
import { PACK, NEW_CATEGORIES } from "./pack-data.mjs";
import { REPLACEMENTS } from "./replacements-data.mjs";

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

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL est requis dans .env.local.");
  process.exit(1);
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

const DAY_MS = 86400000;
function parisDay(offset = 0) {
  return new Date(Date.now() + offset * DAY_MS).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
}

// ---------- NORMALISATION / DOUBLONS ----------
const normText = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const STOP = new Set(
  "le la les un une des de du au aux et ou en a est qui que quel quelle quels quelles combien comment dans sur pour par avec plus ce cette ces son sa ses se ne pas il elle on".split(" "),
);
const words = (s) => new Set(normText(s).split(" ").filter((w) => w.length > 2 && !STOP.has(w)));
function jaccard(a, b) {
  const A = words(a);
  const B = words(b);
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / (A.size + B.size - inter || 1);
}

// Niveau de la banque (libellé complet) -> clé l1..l4.
const LEVEL_KEY = {
  "Les fondations": "l1",
  "Terres et peuples": "l2",
  "Sciences et idées": "l3",
  "L'esprit encyclopédique": "l4",
};

// ---------- CATÉGORIES DES QUESTIONS DE REMPLACEMENT ----------
const CAT_SLUG = {
  Sénégal: "senegal",
  Afrique: "afrique",
  Géographie: "geographie",
  Sciences: "sciences",
  Chimie: "chimie",
  Animaux: "animaux",
  Football: "football",
  Technologie: "technologie",
  Cinéma: "cinema",
  Mythologie: "mythologie",
  Musique: "musique",
  Histoire: "histoire",
  "Sport & Société": "societe",
  "Arts & Lettres": "arts",
  Économie: "economie",
};

// [slug de catégorie, clé de niveau] pour les 37 questions de remplacement (texte récupéré de l'ancienne base).
const REPL_CAT = [
  ["technologie", "l1"], ["afrique", "l1"], ["histoire", "l2"], ["chimie", "l1"], ["geographie", "l1"],
  ["afrique", "l2"], ["afrique", "l2"], ["afrique", "l2"], ["senegal", "l2"], ["sciences", "l1"],
  ["sciences", "l2"], ["animaux", "l2"], ["technologie", "l1"], ["senegal", "l2"], ["technologie", "l1"],
  ["histoire", "l2"], ["geographie", "l2"], ["technologie", "l2"], ["cinema", "l2"], ["musique", "l2"],
  ["mythologie", "l1"], ["mythologie", "l2"], ["animaux", "l1"], ["animaux", "l1"], ["geographie", "l2"],
  ["football", "l1"], ["afrique", "l1"], ["cinema", "l1"], ["musique", "l1"], ["football", "l2"],
  ["football", "l1"], ["sciences", "l1"], ["geographie", "l1"], ["football", "l2"], ["histoire", "l2"],
  ["mythologie", "2"], ["afrique", "l1"],
];
// Le niveau "2" est une coquille de table ; on le corrige en l2.
REPL_CAT[35] = ["mythologie", "l2"];

async function main() {
  const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();
  const q = (text, params) => client.query(text, params);
  await q("begin");

  console.log("→ Schéma…");
  await q(readFileSync("db/schema.sql", "utf8"));

  console.log("→ Nettoyage du contenu existant…");
  await q("delete from public.questions");
  await q("delete from public.reasoning_tests");
  await q("delete from public.levels");
  await q("delete from public.categories");
  await q("delete from public.daily_challenges");

  console.log("→ Textes et paramètres…");
  for (const [key, value, label] of CONTENT) {
    await q(
      `insert into public.site_content (key, value, label, updated_at) values ($1, $2, $3, now())
       on conflict (key) do update set value = excluded.value, label = excluded.label, updated_at = now()`,
      [key, value, label],
    );
  }
  await q(
    `insert into public.game_settings (key, value, label, updated_at) values ('scoring', $1::jsonb, 'Barème des points', now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [JSON.stringify({ points_per_correct: 10 })],
  );

  console.log("→ Catégories…");
  const catIds = {};
  const allCategories = [
    ...CATEGORIES.map((c) => ({ slug: c.key, name: c.name, icon: c.icon, color: c.color, sort: c.sort, description: c.description })),
    ...THEMES.map((t) => ({ slug: t.slug, name: t.name, icon: t.icon, color: t.color, sort: t.sort, description: t.description })),
    ...NEW_CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon, color: c.color, sort: c.sort, description: c.description })),
  ];
  for (const c of allCategories) {
    const r = await q(
      `insert into public.categories (slug, name, description, icon, color, sort_order, is_active)
       values ($1, $2, $3, $4, $5, $6, true) returning id`,
      [c.slug, c.name, c.description, c.icon, c.color, c.sort],
    );
    catIds[c.slug] = r.rows[0].id;
  }

  console.log("→ Niveaux…");
  const levelIds = {};
  const levelDifficulty = {};
  for (const l of LEVELS) {
    const r = await q(
      `insert into public.levels (name, description, difficulty, question_count, pass_score, points_reward, reward_label, required_level_id, sort_order, is_active)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, true) returning id`,
      [l.name, l.description, l.difficulty, l.count, l.pass, l.reward, l.reward_label, l.req ? levelIds[l.req] : null, l.sort],
    );
    levelIds[l.key] = r.rows[0].id;
    levelDifficulty[l.key] = l.difficulty;
  }

  // ---------- QUESTIONS ----------
  // 1) Banque de code : base (40), thèmes (94), pack (100, doublons exacts ignorés).
  const entries = [];
  for (const [lvl, cat, prompt, options, explanation] of QUESTIONS) {
    entries.push({ lvl, cat, prompt, options, explanation, difficulty: levelDifficulty[lvl] ?? 1 });
  }
  for (const t of THEMES) {
    for (const item of t.questions) {
      entries.push({
        lvl: item.level,
        cat: t.slug,
        prompt: item.prompt,
        options: item.options,
        explanation: item.explanation,
        difficulty: item.level === "l1" ? 1 : 2,
      });
    }
  }
  const seenKey = new Set(entries.map((e) => e.cat + "|" + normText(e.prompt)));
  let packSkipped = 0;
  for (const item of PACK) {
    const cat = CAT_SLUG[item.categorie];
    if (!cat) throw new Error(`Catégorie inconnue pour la question ${item.id}: ${item.categorie}`);
    if (!item.options.includes(item.reponse)) throw new Error(`Bonne réponse absente des options (question ${item.id}).`);
    const key = cat + "|" + normText(item.question);
    if (seenKey.has(key)) {
      packSkipped++;
      continue;
    }
    seenKey.add(key);
    entries.push({
      lvl: LEVEL_KEY[item.niveau] ?? item.niveau,
      cat,
      prompt: item.question,
      options: item.options,
      explanation: item.explication,
      difficulty: Math.min(5, Math.max(1, Number(item.difficulte) || 1)),
    });
  }

  // 2) Suppression des doublons de sens (même intitulé ou même réponse avec forte similarité).
  const kept = [];
  let dropped = 0;
  for (const e of entries) {
    const isDup = kept.some((k) => {
      const sim = jaccard(k.prompt, e.prompt);
      return sim >= 0.85 || (sim >= 0.55 && normText(k.options[0] ?? k.answer ?? "") === normText(e.options[0] ?? e.answer ?? ""));
    });
    if (isDup) dropped++;
    else kept.push(e);
  }

  // 3) Ajout des 37 questions de remplacement récupérées (texte de l'ancienne base).
  let replacementsAdded = 0;
  const seenPrompts = new Set(kept.map((e) => normText(e.prompt)));
  REPLACEMENTS.forEach((r, i) => {
    const [cat, lvl] = REPL_CAT[i] ?? ["sciences", "l2"];
    if (seenPrompts.has(normText(r.prompt))) return;
    seenPrompts.add(normText(r.prompt));
    kept.push({
      lvl,
      cat,
      prompt: r.prompt,
      options: r.options,
      answer: r.correct,
      explanation: r.explanation,
      difficulty: levelDifficulty[lvl] ?? 1,
    });
    replacementsAdded++;
  });

  for (const e of kept) {
    const levelId = levelIds[e.lvl];
    const catId = catIds[e.cat];
    if (!levelId) throw new Error(`Niveau introuvable : ${e.lvl}`);
    if (!catId) throw new Error(`Catégorie introuvable : ${e.cat}`);
    const r = await q(
      `insert into public.questions (level_id, category_id, prompt, explanation, difficulty, is_active)
       values ($1, $2, $3, $4, $5, true) returning id`,
      [levelId, catId, e.prompt, e.explanation, e.difficulty],
    );
    const qid = r.rows[0].id;
    const good = e.answer ?? e.options[0];
    for (let i = 0; i < e.options.length; i++) {
      await q(
        `insert into public.question_options (question_id, label, is_correct, sort_order) values ($1, $2, $3, $4)`,
        [qid, e.options[i], e.options[i] === good, i],
      );
    }
  }
  console.log(
    `  Questions : ${kept.length} (${entries.length} avant dédoublonnage, ${packSkipped} doublons exacts du pack ignorés, ${dropped} doublons retirés, ${replacementsAdded} remplaçantes ajoutées).`,
  );

  console.log("→ Tests de raisonnement…");
  let exCount = 0;
  for (const t of TESTS) {
    const test = await q(
      `insert into public.reasoning_tests (title, description, difficulty, duration_seconds, sort_order, score_mode, is_active)
       values ($1, $2, $3, $4, $5, $6, true) returning id`,
      [t.title, t.description, t.difficulty, t.duration, t.sort, t.score_mode ?? "index"],
    );
    const testId = test.rows[0].id;
    for (let i = 0; i < t.exercises.length; i++) {
      const ex = t.exercises[i];
      const exRow = await q(
        `insert into public.reasoning_exercises (test_id, prompt, explanation, points, sort_order)
         values ($1, $2, $3, 10, $4) returning id`,
        [testId, ex.prompt, ex.explanation, i + 1],
      );
      const exId = exRow.rows[0].id;
      const correct = ex.correct ?? 0;
      for (let j = 0; j < ex.options.length; j++) {
        await q(
          `insert into public.reasoning_options (exercise_id, label, is_correct, sort_order) values ($1, $2, $3, $4)`,
          [exId, ex.options[j], j === correct, j],
        );
      }
      exCount++;
    }
  }
  console.log(`  ${TESTS.length} tests, ${exCount} exercices (dont QI : ${QI_TEST.exercises.length}).`);

  console.log("→ Défis quotidiens…");
  await q(
    `insert into public.daily_challenges (day, title, description, question_count, points_reward, is_active)
     values ($1::date, 'Le mélange du jour', 'Cinq questions tirées parmi tous les niveaux. Un bon échauffement.', 5, 30, true)
     on conflict (day) do nothing`,
    [parisDay(0)],
  );
  await q(
    `insert into public.daily_challenges (day, title, description, question_count, points_reward, is_active)
     values ($1::date, 'Spécial sciences', 'Cinq questions actives tous niveaux confondus, avec une préférence pour les sciences et les idées.', 5, 40, true)
     on conflict (day) do nothing`,
    [parisDay(1)],
  );
  // Rotation sur les catégories qui ont au moins une question active.
  const counts = await q(
    `select c.id, c.slug, c.name, count(q.id)::int as n
     from public.categories c join public.questions q on q.category_id = c.id and q.is_active
     group by c.id, c.slug, c.name order by c.sort_order`,
  );
  const rotation = counts.rows.filter((r) => r.n > 0);
  let created = 0;
  for (let d = 0; d < 30; d++) {
    const day = parisDay(d);
    const exists = await q(`select id from public.daily_challenges where day = $1::date`, [day]);
    if (exists.rows.length > 0) continue;
    const cat = rotation[d % rotation.length];
    const questionCount = Math.min(5, cat.n);
    await q(
      `insert into public.daily_challenges (day, title, description, level_id, category_id, question_count, points_reward, is_active)
       values ($1::date, $2, $3, null, $4, $5, 30, true)`,
      [day, `Défi du jour · ${cat.name}`, `${questionCount} questions de ${cat.name} à relever aujourd'hui depuis tous les niveaux.`, cat.id, questionCount],
    );
    created++;
  }
  const totalChallenges = await q("select count(*)::int as n from public.daily_challenges");
  console.log(`  ${totalChallenges.rows[0].n} défis (${created} ajoutés, 30 jours à partir de ${parisDay(0)}).`);

  console.log("→ Comptes de recette…");
  const accounts = [
    { email: "admin@neurone.app", password: "Neurone-Admin-2026!", username: "admin", display_name: "Administrateur", role: "admin" },
    { email: "joueur@neurone.app", password: "Neurone-Joueur-2026!", username: "joueur", display_name: "Joueur test", role: "user" },
  ];
  for (const a of accounts) {
    const existing = await q(`select id from public.profiles where lower(email) = lower($1)`, [a.email]);
    if (existing.rows.length > 0) {
      await q(`update public.profiles set password_hash = $1, role = $2, updated_at = now() where id = $3`, [
        hashPassword(a.password),
        a.role,
        existing.rows[0].id,
      ]);
    } else {
      await q(
        `insert into public.profiles (email, password_hash, username, display_name, role)
         values ($1, $2, $3, $4, $5)`,
        [a.email, hashPassword(a.password), a.username, a.display_name, a.role],
      );
    }
  }
  console.log("  admin@neurone.app et joueur@neurone.app prêts (mots de passe dans .env.accounts.local).");

  await q("commit");
  await client.end();
  console.log("✓ Base Neurone prête.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
