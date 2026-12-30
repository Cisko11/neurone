// Remplit le contenu de démonstration de Neurone.
// ATTENTION : efface le contenu existant (questions, niveaux, catégories, tests, défis, textes, paramètres)
// et la progression liée. Ne pas lancer sur une base contenant des données réelles.
// Usage : npm run seed

import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { THEMES } from "./themes-data.mjs";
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

const DAY_MS = 86400000;
function parisDay(offset = 0) {
  return new Date(Date.now() + offset * DAY_MS).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
}

// ---------- CONTENU ----------
const CONTENT = [
  ["home.eyebrow", "Culture générale · Raisonnement", "Accroche au-dessus du titre"],
  ["home.title", "Affûtez votre esprit, une question à la fois.", "Titre principal"],
  ["home.subtitle", "Neurone mêle culture générale progressive et tests de raisonnement chronométrés. Chaque bonne réponse rapproche du niveau suivant.", "Sous-titre"],
  ["home.cta_primary", "Commencer la culture générale", "Bouton principal"],
  ["home.cta_secondary", "Tenter un test de raisonnement", "Bouton secondaire"],
  ["home.modes_title", "Deux façons de muscler votre cerveau", "Titre de la section modes"],
  ["home.modes_subtitle", "Des parcours courts, exigeants, et toujours explicables.", "Sous-titre de la section modes"],
  ["home.culture_desc", "Des niveaux à débloquer un à un. Réussissez un niveau pour ouvrir le suivant et gagner des points.", "Description du mode culture"],
  ["home.reasoning_desc", "Des séries chronométrées de logique, suites et calcul. Un indice de performance mesure votre précision.", "Description du mode raisonnement"],
  ["home.daily_title", "Le défi du jour", "Titre du défi quotidien"],
  ["home.daily_empty", "Aucun défi n'est programmé aujourd'hui. Revenez demain.", "Message si aucun défi"],
  ["home.leaderboard_title", "Le classement", "Titre du classement"],
  ["culture.title", "Culture générale", "Titre de la page culture"],
  ["culture.subtitle", "Progressez niveau par niveau. Chaque niveau se débloque en réussissant le précédent.", "Sous-titre de la page culture"],
  ["reasoning.title", "Tests de raisonnement", "Titre de la page raisonnement"],
  ["reasoning.subtitle", "Des séries chronométrées pour mesurer votre logique. Votre indice de performance est calculé à partir des points obtenus.", "Sous-titre de la page raisonnement"],
  ["grades.excellent", "Excellent", "Mention au-dessus de 90 %"],
  ["grades.good", "Solide", "Mention de 70 à 89 %"],
  ["grades.average", "À renforcer", "Mention de 50 à 69 %"],
  ["grades.weak", "À retravailler", "Mention sous 50 %"],
  ["footer.tagline", "Un terrain d'entraînement pour l'esprit : culture solide, logique claire.", "Texte du pied de page"],
];

const CATEGORIES = [
  { key: "histoire", name: "Histoire", icon: "🏛️", color: "#B8892B", sort: 1, description: "Dates, grands tournants et figures qui ont façonné le monde." },
  { key: "geographie", name: "Géographie", icon: "🌍", color: "#0F6B63", sort: 2, description: "Terres, fleuves, frontières et cultures du globe." },
  { key: "sciences", name: "Sciences", icon: "🔬", color: "#3B5BA5", sort: 3, description: "Physique, chimie, biologie et exploration de l'univers." },
  { key: "arts", name: "Arts & Lettres", icon: "🎭", color: "#D9482B", sort: 4, description: "Œuvres, auteurs et compositeurs incontournables." },
  { key: "societe", name: "Sport & Société", icon: "🏅", color: "#6B4E9B", sort: 5, description: "Institutions, langues et grandes compétitions." },
];

const LEVELS = [
  { key: "l1", name: "Les fondations", difficulty: 1, count: 10, pass: 70, reward: 50, reward_label: "Premier élan", req: null, sort: 1, description: "Les repères essentiels : capitales, grands auteurs, symboles et notions de base." },
  { key: "l2", name: "Terres et peuples", difficulty: 2, count: 10, pass: 70, reward: 80, reward_label: "Cartographe", req: "l1", sort: 2, description: "Histoire moderne, géographie des continents et découvertes fondatrices." },
  { key: "l3", name: "Sciences et idées", difficulty: 3, count: 10, pass: 75, reward: 120, reward_label: "Esprit scientifique", req: "l2", sort: 3, description: "Physique, biologie, philosophie et histoire des idées." },
  { key: "l4", name: "L'esprit encyclopédique", difficulty: 4, count: 10, pass: 80, reward: 200, reward_label: "Encyclopédiste", req: "l3", sort: 4, description: "Pour ceux qui relient tout : arts, sciences, histoire et langues." },
];

const QUESTIONS = [
  // Niveau 1
  ["l1", "geographie", "Quelle est la capitale de l'Australie ?", ["Canberra", "Sydney", "Melbourne", "Perth"], "Canberra a été choisie en 1908 comme compromis entre Sydney et Melbourne, les deux grandes rivales."],
  ["l1", "geographie", "Combien de continents compte-t-on dans le découpage le plus courant ?", ["7", "5", "6", "8"], "Le découpage usuel retient sept continents : Afrique, Amérique du Nord, Amérique du Sud, Antarctique, Asie, Europe et Océanie."],
  ["l1", "arts", "Qui a écrit « Les Misérables » ?", ["Victor Hugo", "Honoré de Balzac", "Émile Zola", "Gustave Flaubert"], "Victor Hugo publie Les Misérables en 1862."],
  ["l1", "sciences", "Quel est le symbole chimique de l'or ?", ["Au", "Ag", "Or", "Fe"], "Le symbole Au vient du latin aurum. Ag désigne l'argent."],
  ["l1", "geographie", "Quel est le plus grand océan du monde ?", ["L'océan Pacifique", "L'océan Atlantique", "L'océan Indien", "L'océan Arctique"], "Le Pacifique couvre environ un tiers de la surface du globe."],
  ["l1", "histoire", "En quelle année a eu lieu la prise de la Bastille ?", ["1789", "1788", "1792", "1799"], "Le 14 juillet 1789 marque le début de la Révolution française."],
  ["l1", "sciences", "Combien de côtés possède un hexagone ?", ["6", "5", "7", "8"], "Un hexagone a six côtés et six angles."],
  ["l1", "societe", "Quelle est la langue officielle du Brésil ?", ["Le portugais", "L'espagnol", "Le français", "L'anglais"], "Le Brésil est l'ancienne colonie du Portugal et compte la plus grande population lusophone du monde."],
  ["l1", "sciences", "Quelle planète est la plus proche du Soleil ?", ["Mercure", "Vénus", "La Terre", "Mars"], "Mercure orbite à environ 58 millions de kilomètres du Soleil."],
  ["l1", "arts", "Qui a peint La Joconde ?", ["Léonard de Vinci", "Michel-Ange", "Raphaël", "Sandro Botticelli"], "Léonard de Vinci a peint Mona Lisa au début du XVIe siècle."],

  // Niveau 2
  ["l2", "histoire", "Quel traité met fin à la Première Guerre mondiale en 1919 ?", ["Le traité de Versailles", "Le traité de Trianon", "Le traité de Brest-Litovsk", "Le traité de Vienne"], "Le traité de Versailles, signé le 28 juin 1919, règle le sort de l'Allemagne. Trianon concerne la Hongrie."],
  ["l2", "geographie", "Quel fleuve est généralement considéré comme le plus long d'Afrique ?", ["Le Nil", "Le Congo", "Le Niger", "Le Zambèze"], "Le Nil s'étend sur environ 6 700 km. Certaines mesures le placent au coude à coude avec l'Amazone."],
  ["l2", "geographie", "Quel détroit sépare l'Europe de l'Afrique ?", ["Le détroit de Gibraltar", "Le Bosphore", "Les Dardanelles", "Le détroit de Messine"], "Gibraltar relie l'Atlantique à la Méditerranée et sépare l'Espagne du Maroc."],
  ["l2", "histoire", "Qui a perfectionné l'imprimerie à caractères mobiles en Europe ?", ["Johannes Gutenberg", "Nicolas Copernic", "Galilée", "Érasme"], "Gutenberg met au point l'imprimerie à caractères mobiles vers 1450 à Mayence."],
  ["l2", "societe", "Quelle est la monnaie du Japon ?", ["Le yen", "Le won", "Le yuan", "Le ringgit"], "Le yen (¥) est la monnaie du Japon depuis 1871. Le won est coréen, le yuan chinois."],
  ["l2", "histoire", "En quelle année Christophe Colomb atteint-il l'Amérique ?", ["1492", "1487", "1500", "1519"], "Colomb atteint les Bahamas le 12 octobre 1492."],
  ["l2", "geographie", "Quel est le plus petit État du monde par superficie ?", ["Le Vatican", "Monaco", "Nauru", "Saint-Marin"], "Le Vatican couvre environ 0,44 km², devant Monaco (2 km²)."],
  ["l2", "histoire", "Quelle bataille de 1815 met fin au règne de Napoléon ?", ["Waterloo", "Austerlitz", "Iéna", "Leipzig"], "La défaite de Waterloo, le 18 juin 1815, précède l'exil à Sainte-Hélène."],
  ["l2", "geographie", "Dans quel pays se trouve le Machu Picchu ?", ["Le Pérou", "La Bolivie", "Le Mexique", "Le Chili"], "La cité inca du Machu Picchu domine la vallée de l'Urubamba, au Pérou."],
  ["l2", "sciences", "Quel gaz est le plus abondant dans l'atmosphère terrestre ?", ["L'azote", "L'oxygène", "L'argon", "Le dioxyde de carbone"], "L'azote représente environ 78 % de l'atmosphère, l'oxygène 21 %."],

  // Niveau 3
  ["l3", "sciences", "Qui a formulé la théorie de la relativité générale ?", ["Albert Einstein", "Isaac Newton", "Niels Bohr", "Max Planck"], "Einstein publie la relativité générale en 1915, qui décrit la gravitation comme une courbure de l'espace-temps."],
  ["l3", "sciences", "Quelle est l'unité de mesure de l'intensité du courant électrique ?", ["L'ampère", "Le volt", "L'ohm", "Le watt"], "L'ampère (A) mesure l'intensité. Le volt mesure la tension, l'ohm la résistance, le watt la puissance."],
  ["l3", "arts", "Quel philosophe grec a fondé l'Académie d'Athènes ?", ["Platon", "Aristote", "Socrate", "Épicure"], "Platon fonde l'Académie vers 387 av. J.-C. Aristote, son élève, fondera le Lycée."],
  ["l3", "sciences", "Quelle molécule porte l'information génétique chez la plupart des êtres vivants ?", ["L'ADN", "L'ATP", "Le glucose", "L'hémoglobine"], "L'ADN porte l'information génétique. L'ATP est la monnaie énergétique de la cellule."],
  ["l3", "arts", "Qui a écrit le roman « 1984 » ?", ["George Orwell", "Aldous Huxley", "Ray Bradbury", "Franz Kafka"], "George Orwell publie 1984 en 1949. Huxley a écrit Le Meilleur des mondes."],
  ["l3", "histoire", "En quelle année la révolution bolchevique d'Octobre a-t-elle eu lieu ?", ["1917", "1905", "1918", "1921"], "La révolution d'Octobre 1917 porte Lénine et les bolcheviques au pouvoir en Russie."],
  ["l3", "geographie", "Quel est le plus grand désert chaud du monde ?", ["Le Sahara", "Le Gobi", "Le Kalahari", "L'Atacama"], "Le Sahara s'étend sur plus de 9 millions de km². Le Gobi est un désert froid."],
  ["l3", "sciences", "Quelle particule porte une charge électrique négative ?", ["L'électron", "Le proton", "Le neutron", "Le photon"], "L'électron est chargé négativement. Le proton est positif, le neutron neutre."],
  ["l3", "arts", "Qui a composé « La Flûte enchantée » ?", ["Wolfgang Amadeus Mozart", "Ludwig van Beethoven", "Joseph Haydn", "Franz Schubert"], "Mozart crée La Flûte enchantée en 1791, l'année de sa mort."],
  ["l3", "histoire", "Quelle organisation internationale est fondée en 1945 pour maintenir la paix ?", ["L'ONU", "La SDN", "L'OTAN", "L'UNESCO"], "L'ONU est créée le 24 octobre 1945 à San Francisco. La SDN datait de 1920."],

  // Niveau 4
  ["l4", "histoire", "En quelle année l'humanité a-t-elle marché sur la Lune pour la première fois ?", ["1969", "1968", "1971", "1972"], "Neil Armstrong pose le pied sur la Lune le 21 juillet 1969, lors de la mission Apollo 11."],
  ["l4", "sciences", "Quelle est la valeur approchée du nombre d'or ?", ["1,618", "1,414", "1,732", "2,718"], "Le nombre d'or φ vaut (1+√5)/2 ≈ 1,618. 1,414 est √2, 2,718 est e."],
  ["l4", "arts", "Qui a peint « Guernica » ?", ["Pablo Picasso", "Salvador Dalí", "Joan Miró", "Francisco de Goya"], "Picasso peint Guernica en 1937 en réponse au bombardement de la ville basque."],
  ["l4", "histoire", "Quelle dynastie a régné sur la France de 987 à 1328 ?", ["Les Capétiens", "Les Valois", "Les Bourbons", "Les Mérovingiens"], "Hugues Capet est élu roi en 987. Les Valois prennent la suite jusqu'en 1589."],
  ["l4", "societe", "Qui a écrit « De l'esprit des lois » ?", ["Montesquieu", "Jean-Jacques Rousseau", "Voltaire", "Denis Diderot"], "Montesquieu publie De l'esprit des lois en 1748 et y défend la séparation des pouvoirs."],
  ["l4", "geographie", "Quelle est la capitale de l'Éthiopie ?", ["Addis-Abeba", "Nairobi", "Asmara", "Khartoum"], "Addis-Abeba est aussi le siège de l'Union africaine."],
  ["l4", "sciences", "Qui a énoncé les théorèmes d'incomplétude en 1931 ?", ["Kurt Gödel", "Alan Turing", "Bertrand Russell", "David Hilbert"], "Gödel montre que tout système formel cohérent assez riche contient des énoncés vrais mais indémontrables."],
  ["l4", "sciences", "Quel gaz les plantes absorbent-elles principalement pour la photosynthèse ?", ["Le dioxyde de carbone", "L'oxygène", "L'azote", "L'hydrogène"], "La photosynthèse fixe le CO₂ atmosphérique et rejette de l'oxygène."],
  ["l4", "arts", "Quel compositeur est devenu sourd vers la fin de sa vie ?", ["Ludwig van Beethoven", "Jean-Sébastien Bach", "Frédéric Chopin", "Johannes Brahms"], "Beethoven perd l'audition progressivement et compose la Neuvième symphonie alors qu'il est totalement sourd."],
  ["l4", "histoire", "Quel roi d'Angleterre a accordé la Grande Charte (Magna Carta) en 1215 ?", ["Jean sans Terre", "Richard Cœur de Lion", "Henri II", "Édouard Ier"], "La Magna Carta est scellée par Jean sans Terre à Runnymede en juin 1215."],
];

const TESTS = [
  {
    title: "Logique et suites",
    description: "Suites numériques, déductions et syllogismes. Quatre minutes, sans calculatrice inutile.",
    difficulty: 2,
    duration: 240,
    sort: 1,
    exercises: [
      { prompt: "Quel nombre suit la suite : 3, 6, 12, 24, … ?", options: ["48", "36", "30", "42"], correct: 0, explanation: "Chaque terme est le double du précédent : 24 × 2 = 48." },
      { prompt: "Tous les corbeaux sont noirs. Cet oiseau n'est pas noir. Que peut-on en déduire ?", options: ["Ce n'est pas un corbeau", "C'est un corbeau albinos", "Cet oiseau est blanc", "On ne peut rien déduire"], correct: 0, explanation: "Si tous les corbeaux sont noirs, un oiseau non noir ne peut pas être un corbeau (modus tollens)." },
      { prompt: "On sait que A > B et B > C. Quelle affirmation est vraie ?", options: ["A > C", "C > A", "A = C", "Impossible à savoir"], correct: 0, explanation: "La relation « plus grand que » est transitive : A > B > C donc A > C." },
      { prompt: "Quel nombre complète la suite : 1, 1, 2, 3, 5, 8, … ?", options: ["13", "11", "12", "15"], correct: 0, explanation: "Suite de Fibonacci : chaque terme est la somme des deux précédents. 5 + 8 = 13." },
      { prompt: "Cinq machines fabriquent cinq pièces en cinq minutes. Combien de temps mettent cent machines à fabriquer cent pièces ?", options: ["5 minutes", "100 minutes", "20 minutes", "1 minute"], correct: 0, explanation: "Chaque machine fabrique une pièce en cinq minutes. Cent machines travaillent en parallèle : cinq minutes suffisent." },
      { prompt: "Aucun poète n'est comptable. Paul est comptable. Que peut-on conclure ?", options: ["Paul n'est pas poète", "Paul est poète", "Paul est peut-être poète", "Tous les comptables sont poètes"], correct: 0, explanation: "Si aucun poète n'exerce le métier de comptable et que Paul est comptable, Paul ne peut pas être poète." },
    ],
  },
  {
    title: "Calcul et proportions",
    description: "Pourcentages, vitesses, probabilités et moyennes. Cinq minutes, papier autorisé.",
    difficulty: 3,
    duration: 300,
    sort: 2,
    exercises: [
      { prompt: "Combien vaut 15 % de 240 ?", options: ["36", "32", "40", "24"], correct: 0, explanation: "10 % de 240 = 24 ; 5 % = 12 ; donc 15 % = 24 + 12 = 36." },
      { prompt: "Un article coûte 80 €. Son prix augmente de 25 %. Combien coûte-t-il maintenant ?", options: ["100 €", "95 €", "105 €", "120 €"], correct: 0, explanation: "25 % de 80 = 20, donc 80 + 20 = 100 €." },
      { prompt: "Trois ouvriers construisent un mur en 12 jours. Combien de jours faut-il à six ouvriers, au même rythme ?", options: ["6 jours", "4 jours", "8 jours", "24 jours"], correct: 0, explanation: "Deux fois plus d'ouvriers pour le même travail : deux fois moins de temps, soit 6 jours." },
      { prompt: "Un rectangle a un périmètre de 30 cm et une longueur de 10 cm. Quelle est son aire ?", options: ["50 cm²", "40 cm²", "60 cm²", "30 cm²"], correct: 0, explanation: "Largeur = 30/2 − 10 = 5 cm. Aire = 10 × 5 = 50 cm²." },
      { prompt: "Un train parcourt 240 km en 2 h 30. Quelle est sa vitesse moyenne ?", options: ["96 km/h", "90 km/h", "100 km/h", "120 km/h"], correct: 0, explanation: "2 h 30 = 2,5 h. 240 ÷ 2,5 = 96 km/h." },
      { prompt: "Un sac contient 4 boules rouges et 6 boules bleues. Quelle est la probabilité de tirer une boule rouge ?", options: ["2/5", "1/2", "4/6", "1/4"], correct: 0, explanation: "4 chances sur 10, soit 4/10 = 2/5 (40 %)." },
      { prompt: "La moyenne de quatre nombres est 15. On ajoute un cinquième nombre, 20. Quelle est la nouvelle moyenne ?", options: ["16", "17,5", "15,5", "18"], correct: 0, explanation: "Total initial = 4 × 15 = 60. Nouveau total = 80 pour 5 nombres, soit 80 ÷ 5 = 16." },
    ],
  },
  QI_TEST,
];

async function main() {
  console.log("→ Nettoyage du contenu existant…");
  await must(supabase.from("questions").delete().neq("id", "00000000-0000-0000-0000-000000000000"), "delete questions");
  await must(supabase.from("reasoning_tests").delete().neq("id", "00000000-0000-0000-0000-000000000000"), "delete tests");
  await must(supabase.from("levels").delete().neq("id", "00000000-0000-0000-0000-000000000000"), "delete levels");
  await must(supabase.from("categories").delete().neq("id", "00000000-0000-0000-0000-000000000000"), "delete categories");
  await must(supabase.from("daily_challenges").delete().neq("id", "00000000-0000-0000-0000-000000000000"), "delete challenges");

  console.log("→ Textes et paramètres…");
  await must(supabase.from("site_content").upsert(CONTENT.map(([key, value, label]) => ({ key, value, label })), { onConflict: "key" }), "upsert content");
  await must(supabase.from("game_settings").upsert({ key: "scoring", value: { points_per_correct: 10 }, label: "Barème des points" }, { onConflict: "key" }), "upsert scoring");

  console.log("→ Catégories…");
  const catIds = {};
  const allCategories = [
    ...CATEGORIES,
    ...THEMES.map((t) => ({ key: t.slug, name: t.name, icon: t.icon, color: t.color, sort: t.sort, description: t.description })),
  ];
  for (const c of allCategories) {
    const row = await must(
      supabase.from("categories").insert({ slug: c.key, name: c.name, description: c.description, icon: c.icon, color: c.color, sort_order: c.sort, is_active: true }).select("id").single(),
      "insert category " + c.name,
    );
    catIds[c.key] = row.id;
  }

  console.log("→ Niveaux…");
  const levelIds = {};
  for (const l of LEVELS) {
    const row = await must(
      supabase
        .from("levels")
        .insert({
          name: l.name,
          description: l.description,
          difficulty: l.difficulty,
          question_count: l.count,
          pass_score: l.pass,
          points_reward: l.reward,
          reward_label: l.reward_label,
          required_level_id: l.req ? levelIds[l.req] : null,
          sort_order: l.sort,
          is_active: true,
        })
        .select("id")
        .single(),
      "insert level " + l.name,
    );
    levelIds[l.key] = row.id;
  }

  console.log("→ Questions…");
  let qCount = 0;
  const allQuestions = [
    ...QUESTIONS,
    ...THEMES.flatMap((t) => t.questions.map((q) => [q.level, t.slug, q.prompt, q.options, q.explanation])),
  ];
  for (const [lvl, cat, prompt, options, explanation] of allQuestions) {
    const row = await must(
      supabase.from("questions").insert({ level_id: levelIds[lvl], category_id: catIds[cat], prompt, explanation, difficulty: LEVELS.find((l) => l.key === lvl).difficulty, is_active: true }).select("id").single(),
      "insert question",
    );
    await must(
      supabase.from("question_options").insert(options.map((label, i) => ({ question_id: row.id, label, is_correct: i === 0, sort_order: i }))),
      "insert options",
    );
    qCount++;
  }

  console.log("→ Tests de raisonnement…");
  let exCount = 0;
  for (const t of TESTS) {
    const test = await must(
      supabase.from("reasoning_tests").insert({ title: t.title, description: t.description, difficulty: t.difficulty, duration_seconds: t.duration, sort_order: t.sort, score_mode: t.score_mode ?? "index", is_active: true }).select("id").single(),
      "insert test",
    );
    for (let i = 0; i < t.exercises.length; i++) {
      const ex = t.exercises[i];
      const row = await must(
        supabase.from("reasoning_exercises").insert({ test_id: test.id, prompt: ex.prompt, explanation: ex.explanation, points: 10, sort_order: i + 1 }).select("id").single(),
        "insert exercise",
      );
      await must(
        supabase.from("reasoning_options").insert(ex.options.map((label, j) => ({ exercise_id: row.id, label, is_correct: j === ex.correct, sort_order: j }))),
        "insert reasoning options",
      );
      exCount++;
    }
  }

  console.log("→ Défis quotidiens…");
  await must(
    supabase.from("daily_challenges").insert([
      { day: parisDay(0), title: "Le mélange du jour", description: "Cinq questions tirées parmi tous les niveaux. Un bon échauffement.", question_count: 5, points_reward: 30, is_active: true },
      { day: parisDay(1), title: "Spécial sciences", description: "Cinq questions actives tous niveaux confondus, avec une préférence pour les sciences et les idées.", category_id: catIds.sciences ?? null, question_count: 5, points_reward: 40, is_active: true },
    ]),
    "insert challenges",
  );
  // Le second défi est un exemple : on le laisse sans catégorie pour un tirage valide.
  await must(supabase.from("daily_challenges").update({ category_id: null }).eq("day", parisDay(1)), "normalize challenge");

  console.log(`✓ Terminé : ${LEVELS.length} niveaux, ${allCategories.length} catégories, ${qCount} questions, ${TESTS.length} tests, ${exCount} exercices, 2 défis.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
