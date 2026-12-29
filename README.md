# Neurone

Application web de quiz et d'entraînement intellectuel.

- **Culture générale** : progression par niveaux à débloquer.
- **Tests de raisonnement** : séries chronométrées avec indice de performance sur 100.
- **Défi quotidien**, **classement**, **profil** et **administration complète** (sans toucher au code).

Tout le contenu (questions, réponses, explications, catégories, niveaux, tests, textes, barème, défis) est stocké dans Supabase et modifiable depuis `/admin`.

## Stack

| Couche | Technologie |
| --- | --- |
| Framework | Next.js 16 (App Router, TypeScript, Server Actions) |
| Style | Tailwind CSS 4 |
| Base, auth, RLS, logique serveur | Supabase (PostgreSQL, Auth, RPC) |
| Icônes | lucide-react |

## Démarrage local

Prérequis : Node.js 20+ et un projet Supabase (cloud ou CLI local).

```bash
npm install
cp .env.example .env.local   # puis renseignez vos clés Supabase
npm run seed                 # contenu de démonstration + textes + barème
npm run create-admin -- --email vous@exemple.fr --password "MotDePasseSolide" --username admin
npm run dev                  # http://localhost:3000
```

### Variables d'environnement (`.env.local`)

| Variable | Rôle |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publique (publishable / anon) |
| `SUPABASE_SECRET_KEY` | Clé secrète, utilisée **uniquement** par les scripts `seed` et `create-admin`. Jamais exposée au navigateur. |

`.env.example` ne contient aucune clé réelle. `.env.local` est ignoré par Git.

### Base de données

Les migrations sont dans `supabase/migrations/` :

1. `0001_schema.sql` : tables, index, vues, déclencheurs, fonctions.
2. `0002_rls.sql` : politiques RLS, droits par table, fonctions serveur (RPC).
3. `0003-service-role-grants.sql` : droits du rôle `service_role` pour les scripts.

Deux façons de les appliquer :

- **Supabase CLI** : `npx supabase db push` (projet lié) ou `npx supabase db reset` (instance locale).
- **Éditeur SQL du tableau de bord** : coller le contenu des trois fichiers, dans l'ordre.

### Confirmation d'e-mail en local

Par défaut Supabase demande de confirmer l'adresse e-mail à l'inscription. Pour tester localement sans e-mail, désactivez **Authentication → Providers → Email → Confirm email** dans le tableau de bord, ou créez les comptes avec `npm run create-admin` (qui confirme l'adresse automatiquement).

## Comptes créés pour la recette

Deux comptes ont été créés dans le projet Supabase de test :

| Rôle | E-mail |
| --- | --- |
| Administrateur | `admin@neurone.app` |
| Joueur | `joueur@neurone.app` |

Les mots de passe sont dans le fichier local `.env.accounts.local` (ignoré par Git). Changez-les avant tout déploiement public.

## Scripts

| Commande | Effet |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run lint` | ESLint |
| `npm run seed` | Réinitialise le contenu de démonstration (**efface** questions, niveaux, catégories, tests, défis, textes et progression liée) |
| `npm run create-admin -- --email … --password … --username …` | Crée un compte, confirme l'e-mail et lui donne le rôle `admin` (ou réinitialise le mot de passe d'un compte existant) |

## Sécurité

- **Rôles** : `profiles.role` vaut `user` ou `admin`. Un déclencheur interdit à un utilisateur de modifier son propre rôle ou ses points.
- **RLS activée sur toutes les tables.** Lecture publique du contenu, écriture réservée aux administrateurs (`is_admin()`).
- **Bonnes réponses invisibles côté client** : les droits par colonne masquent `is_correct`. Les parties passent par les RPC `start_*` et `submit_session`, qui tirent les questions, corrigent et enregistrent le score côté serveur. L'administrateur lit les options via les vues `admin_question_options` et `admin_reasoning_options`.
- **Accès admin vérifié trois fois** : le proxy (`src/proxy.ts`) filtre la route, le layout `/admin` vérifie le rôle, les actions serveur appellent `requireAdmin()`, et RLS protège la base.
- **Anti-triche** : une session de jeu (`play_sessions`) est créée au démarrage, expire après 3 h et ne peut être soumise qu'une fois.

## Structure

```
src/
  app/                 pages (accueil, culture, raisonnement, défi, jouer, tests, résultats, classement, profil, admin)
  components/          composants UI, moteur de quiz, formulaires admin
  lib/
    actions/           actions serveur (auth, jeu, profil, admin)
    supabase/          clients navigateur, serveur et proxy
    data.ts, types.ts  accès aux contenus et types
scripts/               seed.mjs, create-admin.mjs
supabase/migrations/   schéma SQL, RLS et RPC
docs/ADMIN.md          guide d'administration
```

## Déploiement (plus tard)

Le projet est prêt pour GitHub + Vercel : ajoutez les variables `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dans Vercel. La clé secrète ne doit pas y être nécessaire (scripts locaux uniquement). Aucun déploiement n'a été effectué dans cette phase.
