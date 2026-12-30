// Contenu du test de QI — partagé par seed.mjs et seed-qi.mjs.

export const QI_TEST = {
  title: "Test de QI",
  description:
    "Quinze questions de logique, de suites et de calcul pour estimer votre QI et découvrir à quelle grande figure il ressemble.",
  difficulty: 3,
  duration: 600,
  sort: 3,
  score_mode: "iq",
  exercises: [
    {
      prompt: "Quel nombre suit la suite : 2, 6, 12, 20, 30, … ?",
      options: ["42", "40", "36", "44"],
      explanation: "Les écarts augmentent de 2 en 2 : +4, +6, +8, +10, puis +12. 30 + 12 = 42.",
    },
    {
      prompt: "Si tous les A sont des B et que certains B sont des C, que peut-on conclure ?",
      options: ["Certains A sont peut-être des C", "Tous les A sont des C", "Aucun A n'est un C", "Tous les C sont des A"],
      explanation: "Les A font partie des B, et une partie seulement des B sont des C. On ne peut donc rien affirmer de sûr pour les A.",
    },
    {
      prompt: "Quel nombre suit la suite : 3, 7, 15, 31, … ?",
      options: ["63", "62", "47", "64"],
      explanation: "Chaque terme vaut le double du précédent plus 1 : 31 × 2 + 1 = 63.",
    },
    {
      prompt: "Un train roule à 60 km/h. Combien de temps met-il pour parcourir 45 km ?",
      options: ["45 minutes", "30 minutes", "40 minutes", "1 heure"],
      explanation: "À 60 km/h, il parcourt 1 km par minute. 45 km prennent donc 45 minutes.",
    },
    {
      prompt: "Quel intrus ne va pas avec les autres : Pomme, Poire, Carotte, Cerise ?",
      options: ["Carotte", "Pomme", "Poire", "Cerise"],
      explanation: "Pomme, poire et cerise sont des fruits. La carotte est un légume.",
    },
    {
      prompt: "Cinq ouvriers construisent un mur en dix jours. Combien de jours faut-il à dix ouvriers, au même rythme ?",
      options: ["5 jours", "20 jours", "10 jours", "2 jours"],
      explanation: "Deux fois plus d'ouvriers pour le même travail : deux fois moins de temps, soit 5 jours.",
    },
    {
      prompt: "Quel nombre suit la suite : 1, 4, 9, 16, 25, … ?",
      options: ["36", "30", "35", "49"],
      explanation: "Ce sont les carrés des nombres entiers : 1², 2², 3², 4², 5², puis 6² = 36.",
    },
    {
      prompt: "Quel est le plus grand de ces nombres ?",
      options: ["1/3", "0,3", "2/7", "0,25"],
      explanation: "1/3 ≈ 0,333, 2/7 ≈ 0,286. Le plus grand est donc 1/3.",
    },
    {
      prompt: "Un père a trois fois l'âge de son fils. Ensemble, ils ont 60 ans. Quel âge a le fils ?",
      options: ["15 ans", "20 ans", "12 ans", "18 ans"],
      explanation: "Fils + père = 4 parts égales, donc une part vaut 60 ÷ 4 = 15 ans. Le père a 45 ans.",
    },
    {
      prompt: "Quelle lettre suit la série : A, C, E, G, … ?",
      options: ["I", "H", "J", "K"],
      explanation: "On saute une lettre à chaque fois : A, C, E, G, puis I.",
    },
    {
      prompt: "Aucun chat n'est un chien. Certains animaux sont des chats. Que peut-on conclure ?",
      options: [
        "Certains animaux ne sont pas des chiens",
        "Tous les animaux sont des chiens",
        "Aucun animal n'est un chien",
        "Certains chiens sont des chats",
      ],
      explanation: "Les animaux qui sont des chats ne sont pas des chiens : certains animaux ne sont donc pas des chiens.",
    },
    {
      prompt: "Un carré a un côté de 6 cm. On double la longueur de chaque côté. Par combien l'aire est-elle multipliée ?",
      options: ["4", "2", "8", "6"],
      explanation: "Les longueurs sont multipliées par 2, donc l'aire est multipliée par 2² = 4 (de 36 à 144 cm²).",
    },
    {
      prompt: "Combien vaut 0,5 + 0,25 × 4 ?",
      options: ["1,5", "3", "1,25", "2"],
      explanation: "La multiplication passe avant l'addition : 0,25 × 4 = 1, puis 0,5 + 1 = 1,5.",
    },
    {
      prompt: "Quel nombre suit la suite : 8, 27, 64, 125, … ?",
      options: ["216", "200", "256", "180"],
      explanation: "Ce sont les cubes des nombres entiers : 2³, 3³, 4³, 5³, puis 6³ = 216.",
    },
    {
      prompt: "Une urne contient 3 boules rouges et 2 boules blanches. Quelle est la probabilité de tirer une boule rouge ?",
      options: ["3/5", "2/5", "1/2", "3/2"],
      explanation: "Il y a 3 boules rouges sur 5 boules au total, soit une probabilité de 3/5 (60 %).",
    },
  ],
};
