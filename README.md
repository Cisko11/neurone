# Neurone

Application web de quiz et d'entraînement intellectuel.

- **Culture générale** : progression par niveaux à débloquer.
- **Thèmes** : football, animaux, Afrique, Sénégal, histoire, géographie…
- **Tests de raisonnement** : séries chronométrées avec indice de performance sur 100.
- **Test de QI** : quinze questions chronométrées, QI estimé et comparaison avec de grandes figures.
- **Défi quotidien**, **classement**, **profil** et **administration complète** (sans toucher au code).

Tout le contenu (questions, réponses, explications, catégories, niveaux, tests, textes, barème, défis) est stocké dans une base PostgreSQL Neon et modifiable depuis `/admin`.

## Stack

| Couche | Technologie |
| --- | --- |
| Framework | Next.js 16 (App Router, TypeScript, Server Actions) |
| Style | Tailwind CSS 4 |
| Base de données | Neon (PostgreSQL serverless), accès via `@neondatabase/serverless` |
| Authentification | Maison : mots de passe hachés (scrypt), sessions en base et cookie `httpOnly` |
| Icônes | lucide-react |

## Démarrage local

Prérequis : Node.js 20+ et un projet Neon (ou toute base PostgreSQL).

```bash
npm install
cp .env.example .env.local   # puis renseignez DATABASE_URL
npm run db:setup             # schéma + contenu complet + comptes de recette
npm run dev                  # http://localhost:3000
```

### Variables d'environnement (`.env.local`)

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Chaîne de connexion PostgreSQL du projet Neon. Jamais exposée au navigateur. |

`.env.example` ne contient aucune clé réelle. `.env.local` est ignoré par Git.

### Base de données

- `db/schema.sql` : tables, index, vue `leaderboard`, déclencheurs et fonctions serveur (`start_level_quiz`, `start_category_quiz`, `start_reasoning_test`, `start_daily_challenge`, `submit_session`).
- `npm run db:setup` : applique le schéma puis charge tout le contenu du code (40 questions de base, 94 questions de thèmes, banque de 100 questions, 37 questions de remplacement, 3 tests de raisonnement, 15 questions de QI, 21 textes, barème, 30 défis quotidiens) et crée deux comptes de recette.

Les scripts utilisent `pg` avec `DATABASE_URL`. Pour appliquer seulement le schéma : `psql "$DATABASE_URL" -f db/schema.sql`.

## Comptes de recette

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Administrateur | `admin@neurone.app` | `Neurone-Admin-2026!` |
| Joueur | `joueur@neurone.app` | `Neurone-Joueur-2026!` |

Changez ces mots de passe avant tout déploiement public (`npm run create-admin` pour un autre compte admin).

## Scripts

| Commande | Effet |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run lint` | ESLint |
| `npm run db:setup` | Réinitialise le contenu (questions, niveaux, catégories, tests, défis, textes) et la progression liée, puis recrée les comptes de recette. **Efface le contenu et l'historique existants.** |
| `npm run create-admin -- --email … --password … --username …` | Crée un compte administrateur (ou réinitialise son mot de passe et lui donne le rôle `admin`) |

## Sécurité

- **Rôles** : `profiles.role` vaut `user` ou `admin`. Un utilisateur ne peut pas modifier son propre rôle ni ses points (aucune écriture directe sur `profiles` n'est exposée côté client).
- **Pas d'accès direct à la base depuis le navigateur.** Toutes les requêtes passent par le serveur Next.js (Server Components et Server Actions) avec `DATABASE_URL`.
- **Bonnes réponses invisibles côté client** : les parties passent par les fonctions SQL `start_*` et `submit_session`, qui tirent les questions sans `is_correct`, corrigent et enregistrent le score côté serveur.
- **Accès admin vérifié** : le proxy exige une session pour `/admin`, le layout `/admin` vérifie le rôle, et chaque action serveur appelle `requireAdmin()`.
- **Anti-triche** : une session de jeu (`play_sessions`) est créée au démarrage, expire après 3 h et ne peut être soumise qu'une fois.
- **Mots de passe** : hachage scrypt avec sel aléatoire ; sessions par jeton aléatoire de 32 octets, cookie `httpOnly`, `sameSite=lax`, `secure` en production, durée 30 jours.

## Structure

```
src/
  app/                 pages (accueil, culture, thèmes, raisonnement, QI, défi, jouer, tests, résultats, classement, profil, admin)
  components/          composants UI, moteur de quiz, formulaires admin
  lib/
    actions/           actions serveur (auth, jeu, profil, admin)
    db.ts, auth.ts     accès Neon et sessions
    data.ts, types.ts  accès aux contenus et types
scripts/               db-setup.mjs, create-admin.mjs, données de contenu (content-data, themes-data, pack-data, qi-data, replacements-data)
db/schema.sql          schéma PostgreSQL, fonctions serveur et vue classement
docs/ADMIN.md          guide d'administration
```

## Déploiement

GitHub (`Cisko11/neurone`, branche `main`) + Vercel avec déploiement automatique. La variable `DATABASE_URL` doit être définie dans Vercel (Production, Preview, Development). Le projet Neon de production est `neurone` (région `eu-west-2`).
