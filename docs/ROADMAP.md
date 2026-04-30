# Roadmap - Football Simulator DZ

Cette roadmap part de l'etat actuel du projet. Les modules deja faits ne doivent pas etre recrees.

## Etat actuel

Le projet dispose deja de la fondation suivante:

- API Express TypeScript avec Prisma PostgreSQL.
- App Expo TypeScript avec Expo Router.
- Auth email/password avec OTP email.
- Mode invite avec nom de manager.
- Persistance de session mobile.
- Club gate apres connexion.
- Wizard creation club: nom club, stade, ultras, wilaya, ville, ecusson, maillots domicile et exterieur.
- Menu de jeu de base connecte au club.

## Phase 1 - Alignement et donnees core

Objectif: stabiliser la documentation, puis poser les donnees football.

1. Audit architecture et documentation.
2. Donnees football core: wilayas, villes, profils clubs bots, positions, personnalites, attributs joueurs.
3. Seed reproductible et migrations Prisma.

Resultat attendu: le projet a un modele clair et une base de donnees prete pour saisons, divisions et effectifs.

## Phase 2 - Competition

Objectif: rendre le club jouable dans une division.

1. Saisons et divisions.
2. Remplissage par clubs bots.
3. Calendrier aller-retour de 26 journees pour 14 equipes.
4. Classement initial.
5. Menu affichant saison, division, journee et prochain match.

Resultat attendu: chaque club humain rejoint une competition coherente et testable.

## Phase 3 - Effectif et joueurs

Objectif: donner une equipe au manager.

1. Generation effectif initial.
2. Attributs techniques, physiques, mentaux et gardien.
3. Contrats, salaires, valeur, age, potentiel.
4. Fatigue, moral, statut joueur.
5. Ecran Effectif mobile avec filtres.

Resultat attendu: le manager peut consulter et comprendre son groupe.

## Phase 4 - Tactique

Objectif: permettre au manager d'influencer le terrain.

1. Formations de base: 4-4-2, 4-3-3, 4-2-3-1, 3-5-2, 5-3-2.
2. Tactique collective: mentalite, pressing, tempo, largeur, ligne defensive.
3. Consignes individuelles par poste.
4. Terrain 2D tactique mobile.
5. Sauvegarde/rechargement securise.

Resultat attendu: une tactique persistante, validee et utilisee par le moteur match.

## Phase 5 - Match engine v1

Objectif: simuler un match cote serveur sans live 2D au depart.

1. Moteur deterministe base sur seed.
2. Score, statistiques, xG, evenements, notes.
3. Influence tactique, fatigue, moral, home advantage.
4. Mise a jour standings en transaction.
5. Resultat visible dans le menu et rapport simple.

Resultat attendu: meme seed + memes entrees donnent le meme match, et le classement reste coherent.

## Phase 6 - Live 2D et changements tactiques

Objectif: donner l'impression de regarder son equipe jouer, sans construire une IA football 3D.

1. Timeline de ticks/evenements.
2. Terrain 2D mobile avec cercles joueurs, ballon, stamina et commentaire.
3. Vitesses x1, x2, x4 et pause.
4. Changements tactiques et substitutions.
5. Limites anti-abus et logs.

Resultat attendu: le match devient vivant, lisible et controle par le manager.

## Phase 7 - Apres-match, moral et vestiaire

Objectif: connecter performance sportive et gestion humaine.

1. Notes individuelles.
2. Critiquer, feliciter ou ignorer.
3. Effets moral/confiance selon personnalite.
4. Stamina, momentum et moral persistants.
5. Scenarios de vestiaire.

Resultat attendu: les decisions du manager ont des consequences humaines.

## Phase 8 - Media et narration

Objectif: donner un monde autour du club.

1. Journal de division.
2. Interviews.
3. Reputation manager.
4. DZ FanZone.
5. Articles automatiques apres journees.

Resultat attendu: le joueur ressent la pression publique et la vie du championnat.

## Phase 9 - Entrainement, relations et progression

Objectif: structurer la progression sportive.

1. Plans d'entrainement.
2. Recuperation et blessures.
3. Relations joueurs.
4. Ententes tactiques.
5. Progression attributs et forme.

Resultat attendu: la preparation influence la performance future.

## Phase 10 - Mercato et economie

Objectif: ouvrir la gestion long terme.

1. Marche des transferts.
2. Offres et contrats.
3. Budget, ledger, salaires.
4. Sponsors, stade, billetterie.
5. Anti-abus et audit.

Resultat attendu: les finances et le mercato sont securises et persistants.

## Phase 11 - Jobs, admin et exploitation

Objectif: rendre le jeu exploitable.

1. Jobs PostgreSQL idempotents.
2. Simulation journee/semaine/saison.
3. Admin securise.
4. Audit logs.
5. Monitoring et retries.

Resultat attendu: la saison peut avancer sans doublons et les incidents sont visibles.

## Phase 12 - Performance et beta

Objectif: preparer une beta stable.

1. Revue mobile UX.
2. Performance API et Prisma.
3. Pagination/virtualisation.
4. Checklist beta.
5. Seed demo complet.
6. Tests end-to-end manuels.

Resultat attendu: le jeu est testable par un utilisateur externe.

## Contraintes non negociables

- Prisma migration pour chaque evolution DB.
- Aucune requete SQL brute.
- UI joueur en francais.
- Mobile-first.
- Tests systematiques.
- Ownership strict sur toute ressource club.
- Transactions Prisma sur operations critiques.

## Risques a surveiller

- Moteur match trop ambitieux: garder logique serveur simple, deterministe et testee.
- Jobs saisonniers: rendre chaque job idempotent et locke.
- Triche transferts/finances: audit, bornes et transactions.
- Performance mobile: listes virtualisees, animations legeres, pas de sur-rendu.
- Ownership: tests cross-club obligatoires.
