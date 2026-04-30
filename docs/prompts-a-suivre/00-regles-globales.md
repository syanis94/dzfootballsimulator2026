# 00 - Regles globales pour tous les prochains prompts

Utilise ces regles avant chaque prompt de ce dossier.

## Contexte obligatoire

Tu travailles dans un projet existant, pas dans un nouveau projet. Ne recree pas le projet, ne remplace pas l'architecture, ne casse pas les modules existants.

Stack actuelle:

- `mobile/`: Expo Router, React Native, TypeScript, React Query, Zod, react-hook-form, lucide-react-native.
- `backend/`: Express, TypeScript, Prisma, PostgreSQL, JWT, bcryptjs, nodemailer, Helmet, CORS, rate limit.
- Auth existante: register, login, OTP email, mode invite, stockage token, gate de session.
- Club existant: creation club, `GET /api/clubs/me`, `POST /api/clubs`, wizard mobile.

## Regles de comportement

1. Consulte la reference locale Opus 4.7 avant de commencer.
2. Inspecte toujours le code existant avant de modifier.
3. Utilise TDD quand tu ajoutes une feature ou corriges un bug: test rouge, implementation, test vert.
4. Utilise Prisma uniquement pour la DB. Pas de `$queryRaw`, `$executeRaw`, `queryRawUnsafe`, `executeRawUnsafe`.
5. Chaque changement de schema DB doit avoir une migration Prisma.
6. Les textes visibles par le joueur doivent etre en francais.
7. Les noms de fichiers, types, services et DTO peuvent rester en anglais.
8. Toute route club doit verifier l'authentification et l'appartenance du club.
9. Les operations critiques doivent utiliser des transactions Prisma.
10. Les montants financiers doivent etre stockes en centimes/dinars mineurs sous forme d'entiers.
11. Les moteurs aleatoires doivent etre deterministes avec une seed explicite.
12. Ne mets pas de logique metier lourde dans les composants React Native.
13. Garde une architecture modulaire: `modules` backend, `features` mobile.
14. Ajoute des tests unitaires pour la logique pure et des tests d'integration pour les services critiques.
15. A la fin, execute au minimum les commandes pertinentes:
    - Backend: `npm run typecheck`, `npm run build`, `npx tsx --test tests\\*.test.ts`, `npx prisma migrate status`.
    - Mobile: `npm run typecheck`, `npm run test`, `npm run lint`.

## Definition of done

Un prompt est termine seulement si:

- Les fichiers changes sont listes.
- Les migrations DB sont creees et appliquees si necessaire.
- Les tests passent.
- Le serveur backend peut redemarrer.
- Le mobile compile.
- Le flux manuel de base est explique.

