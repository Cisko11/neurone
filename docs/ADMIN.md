# Guide d'administration — Neurone

L'espace d'administration est accessible à l'adresse `/admin`. Il est réservé aux comptes ayant le rôle `admin` (vérifié côté serveur et par RLS).

## Principes

1. **Tout le contenu est en base.** Une question, un niveau ou un texte ajouté dans l'administration est immédiatement visible par les joueurs, sans redéploiement.
2. **Les joueurs ne reçoivent jamais les bonnes réponses avant validation.** La correction est faite par la base (RPC `submit_session`).
3. **Les suppressions sont définitives** et demandent une confirmation.

## Questions

Menu **Questions**.

- **Créer** : bouton « Nouvelle question ». Choisissez un niveau (obligatoire), une catégorie (optionnelle), saisissez l'intitulé, 2 à 6 propositions, cochez **une seule** bonne réponse, ajoutez une explication et éventuellement une image (URL https).
- **Modifier** : bouton « Modifier » sur la ligne.
- **Activer / désactiver** : une question inactive reste en base mais n'est plus tirée dans les parties. Utile pour préparer un lot de questions sans les publier.
- **Supprimer** : supprime la question et ses propositions.
- **Recherche et filtre** : par intitulé et par niveau.

Conseils de rédaction : une seule idée par question, explications courtes qui justifient la bonne réponse, propositions de longueur comparable.

## Catégories

Menu **Catégories**. Une catégorie regroupe des questions par thème (nom, description, icône emoji, visuel URL, couleur d'accent, ordre, visibilité). Supprimer une catégorie ne supprime pas ses questions : elles deviennent « sans catégorie ».

## Niveaux

Menu **Niveaux**. Un niveau définit :

| Champ | Effet |
| --- | --- |
| Difficulté (1–5) | Affichage : Novice, Curieux, Averti, Érudit, Encyclopédie |
| Questions par partie | Nombre de questions tirées au hasard parmi les questions actives du niveau |
| Seuil de réussite (%) | Pourcentage de bonnes réponses pour réussir le niveau |
| Points de récompense | Bonus ajouté quand le niveau est réussi |
| Libellé de récompense | Texte libre affiché à côté des points |
| Condition de déblocage | Le niveau choisi doit être réussi avant de jouer celui-ci. Aucune condition = ouvert |
| Ordre d'affichage | Ordre dans le parcours |
| Actif | Masque le niveau s'il est désactivé |

Les dépendances circulaires sont refusées. Supprimer un niveau supprime ses questions et la progression associée.

**Astuce** : le premier niveau sans condition est le point d'entrée des nouveaux joueurs. Ajoutez au moins autant de questions actives que le « nombre de questions par partie » pour éviter les tirages trop répétitifs.

## Tests de raisonnement

Menu **Raisonnement**.

1. Créez un test : titre, description, difficulté, **durée en secondes** (60 à 7200, ex. 900 = 15 minutes), ordre, actif.
2. Cliquez ensuite sur « Gérer les exercices ».
3. Chaque exercice a un énoncé, un nombre de points (10 par défaut), une explication, une image optionnelle et 2 à 6 propositions avec une seule bonne réponse.
4. L'ordre d'affichage des exercices suit le champ « Ordre ».

**Calcul de l'indice de performance** : `points obtenus ÷ points maximum × 100`. Le chrono est géré côté navigateur ; le serveur enregistre le temps utilisé et refuse une session expirée ou déjà validée. Les points des exercices s'ajoutent aussi au total du joueur.

## Défis quotidiens

Menu **Défis quotidiens**. Un défi par date (format AAAA-MM-JJ, fuseau Europe/Paris). Choisissez un titre, une description, un nombre de questions, un bonus de points et, éventuellement, un niveau et une catégorie pour restreindre le tirage. Sans restriction, les questions sont tirées parmi toutes les questions actives.

Le bonus est accordé une seule fois, si le joueur atteint 70 %. Les bonnes réponses rapportent toujours le barème normal.

## Utilisateurs

Menu **Utilisateurs**.

- Liste des comptes avec points, niveaux réussis, parties et meilleur indice de raisonnement.
- **Rôle** : « Promouvoir admin » / « Rétrograder ». Vous ne pouvez pas retirer votre propre rôle.
- **Réinitialiser la progression** : remet les points à zéro, efface les niveaux réussis, l'historique des quiz/tests et les défis validés. Utile pour gérer le classement (retirer un joueur, repartir de zéro).

Le classement public (`/classement`) est calculé à partir des points totaux puis des niveaux réussis.

## Textes et paramètres

Menu **Textes & paramètres**.

- **Barème** : points par bonne réponse (par défaut 10), appliqué aux quiz de culture générale et aux défis.
- **Textes éditoriaux** : contenu de la page d'accueil, des pages culture et raisonnement, appréciations des résultats et pied de page. Chaque champ est enregistré dans `site_content` et relu à l'affichage. Un champ laissé vide affiche le texte de secours prévu par l'application.

## Bonnes pratiques

- Préparez les nouvelles questions en **inactif**, vérifiez-les, puis activez-les.
- Ne lancez `npm run seed` que sur une base de test : ce script efface tout le contenu et la progression.
- Chaque compte admin est un accès complet : limitez leur nombre.
