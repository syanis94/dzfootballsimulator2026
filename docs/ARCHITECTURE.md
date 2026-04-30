# Architecture - Football Simulator DZ

Ce document decrit l'architecture actuelle du projet et les conventions a conserver pour la suite du cahier des charges. Le projet existe deja: il ne faut pas le recreer, ni remplacer sa stack.

## Vue d'ensemble

Football Simulator DZ est compose de deux applications principales:

- `mobile/`: application Expo React Native avec Expo Router, TypeScript, React Query, Zod, react-hook-form, SecureStore/AsyncStorage et lucide-react-native.
- `backend/`: API Node.js Express en TypeScript, Prisma, PostgreSQL, JWT, bcryptjs, nodemailer, Helmet, CORS, compression, rate limiting et validation Zod.

Le backend expose actuellement:

- `GET /health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/otp/confirm`
- `POST /api/auth/guest`
- `GET /api/clubs/me`
- `POST /api/clubs`

Le schema Prisma actuel contient `User`, `OtpCode` et `Club`. Les migrations presentes sont `20260428203807_init_auth` et `20260428210850_create_clubs`.

## Architecture backend

Le backend suit une architecture modulaire dans `backend/src`.

`src/http` contient les briques HTTP transversales: creation Express dans `app.ts`, gestion d'erreurs, wrapper async, authentification JWT, contexte auth et erreurs applicatives.

`src/config` contient la validation d'environnement. Les secrets vivent dans `.env`, qui ne doit pas etre expose ni documente avec ses valeurs reelles.

`src/database/prisma.ts` expose le client Prisma partage.

`src/modules/auth` contient l'authentification. Le module separe controleurs, routes, schemas Zod, repository Prisma, service metier, hash password, mailer OTP et service JWT. Le flux actuel est: inscription ou login avec email/password, creation d'un challenge OTP, envoi email ou fallback de developpement, confirmation OTP, puis generation JWT. Le mode invite cree un utilisateur `GUEST` avec un nom de manager et retourne un JWT.

`src/modules/clubs` contient la creation et la lecture du club du manager connecte. Les routes sont protegees par `authenticate`. Le service empeche la creation d'un second club pour le meme utilisateur. Le repository utilise Prisma uniquement, sans SQL brut.

Les prochains modules doivent suivre ce modele:

- `src/modules/competitions` pour saisons, divisions, calendrier, standings.
- `src/modules/squad` ou `src/modules/players` pour joueurs, attributs, contrats, fatigue et moral.
- `src/modules/tactics` pour formations et consignes individuelles.
- `src/modules/match-engine` pour simulation logique deterministe.
- `src/modules/matches` pour resultats, live ticks, rapports et changements tactiques.
- `src/modules/scenarios` pour vestiaire, evenements humains et choix manager.
- `src/modules/media` pour presse, interviews, journal et FanZone.
- `src/modules/training` pour entrainement, recuperation et blessures.
- `src/modules/transfers` pour mercato, offres, contrats et anti-abus.
- `src/modules/finances` pour budget, ledger, sponsors, stade et billetterie.
- `src/modules/jobs` pour jobs PostgreSQL idempotents.
- `src/modules/admin` pour exploitation, audit et moderation.

## Architecture mobile

Le mobile suit Expo Router dans `mobile/src/app` et une architecture par features dans `mobile/src/features`.

`src/core` contient la configuration, le client reseau, le stockage securise, les providers et le theme.

`src/shared` contient les composants reutilisables comme `AppText`, `AppCard` et `Screen`.

`src/features/auth` contient les ecrans login, register, OTP, invite, le bootstrap de session, les validations Zod et l'API auth.

`src/features/clubs` contient l'API club, les options de creation de club, le club gate et le wizard de creation.

`src/features/home` contient le menu de jeu connecte au club du manager.

Le flux mobile actuel est:

1. `src/app/index.tsx` affiche `AuthBootstrapScreen`.
2. Si un token existe, l'app redirige vers `/club-gate`.
3. Sinon, elle affiche `LoginScreen`.
4. Apres login OTP ou mode invite, l'app stocke le JWT et va vers `/club-gate`.
5. `ClubGateScreen` appelle `GET /api/clubs/me`.
6. Sans club, le joueur va vers `/club/create`.
7. Avec club, le joueur va vers `/(tabs)`.
8. Le menu de jeu affiche le club, le stade, la localisation, les ultras et les entrees Championnat, Effectif, Entrainement et Marche.

Les prochains ecrans doivent rester dans `mobile/src/features/<feature>` avec routes Expo fines dans `mobile/src/app`. Les composants React Native ne doivent pas contenir de logique metier lourde; cette logique doit aller dans des services, hooks, schemas ou helpers testes.

## Donnees et persistence

La base est PostgreSQL, accedee via Prisma. Toute evolution de `backend/prisma/schema.prisma` doit etre accompagnee d'une migration Prisma creee avec `npx prisma migrate dev --name <nom>`.

Les operations critiques devront utiliser des transactions Prisma, en particulier: creation de divisions et fixtures, simulation de match, mise a jour standings, transferts, finances, blessures, scenarios et jobs saisonniers.

Les futurs montants financiers doivent etre stockes en entiers en unite mineure et affiches en DZD avec locale francaise.

## Securite

Le backend applique Helmet, CORS configure, limite JSON, rate limits et erreurs normalisees. Les routes club passent par JWT. Les mots de passe et codes OTP sont hashes.

Regles a conserver:

- Ne jamais exposer secrets, `.env`, hashes, tokens prives ou stack traces au client.
- Valider toutes les mutations avec Zod ou schema equivalent.
- Verifier l'authentification et l'ownership avant toute operation club.
- Journaliser les actions critiques quand le module audit sera ajoute.
- Interdire les requetes SQL brutes dans le code applicatif.

## Tests et qualite

Le backend utilise le runner Node via `tsx --test`. Le mobile utilise Jest avec `jest-expo` et React Native Testing Library.

Commandes de reference:

- Backend: `npm run typecheck`, `npm run build`, `npx tsx --test tests\\*.test.ts`, `npx prisma migrate status`.
- Mobile: `npm run typecheck`, `npm run test`, `npm run lint`.

Les prochains modules doivent ajouter des tests unitaires pour la logique pure et des tests d'integration pour les services critiques.

## Contraintes non negociables

- Ne pas recreer le projet.
- Conserver Expo mobile + Express API + Prisma PostgreSQL.
- Creer une migration Prisma a chaque changement de schema DB.
- Ne pas utiliser de SQL brut dans le code applicatif.
- Garder les textes visibles par le joueur en francais.
- Garder une experience mobile-first.
- Ajouter des tests avant ou avec chaque feature.
- Garder les modules backend et mobile separes par domaine.

## Risques principaux

La simulation de match peut devenir trop ambitieuse. Elle doit rester un moteur logique serveur deterministe, puis alimenter une visualisation 2D simple cote mobile.

Les jobs saisonniers peuvent dupliquer des donnees si l'idempotence n'est pas stricte. Ils devront utiliser locks, statuts et logs.

Le mercato et les finances peuvent ouvrir des failles de triche. Les operations devront etre transactionnelles, auditees et bornees.

Les performances mobile peuvent souffrir si les ecrans affichent trop de donnees ou d'animations. Les listes longues devront etre paginees ou virtualisees.

L'ownership cross-club est le risque securite central. Toute lecture ou mutation d'une ressource liee a un club doit prouver que le manager connecte possede ce club ou possede un role admin explicite.

