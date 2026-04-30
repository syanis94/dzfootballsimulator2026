# Prompts a suivre - Football Simulator DZ

Ce dossier adapte les prompts originaux `football-manager-dz-codex-prompts-v2.html` et le cahier des charges `cahier-des-charges.html` au projet actuel.

Etat actuel du projet a conserver:

- Mobile: Expo Router, React Native, TypeScript, React Query, Zod, SecureStore/AsyncStorage.
- Backend: Node.js, Express, TypeScript, Prisma, PostgreSQL, JWT, OTP email, Helmet, CORS, rate limit.
- Deja fait: login email/password + OTP, inscription + OTP, mode invite avec nom manager, persistance de session, creation de club, verification club, menu de jeu.
- Base DB actuelle: `User`, `OtpCode`, `Club`.
- Regle obligatoire: si le schema Prisma change, faire une migration `npx prisma migrate dev --name <nom>`.
- Interdit: requetes SQL brutes dans le code applicatif.

Ordre recommande:

1. Lire `00-regles-globales.md`.
2. Executer les prompts dans l'ordre numerique.
3. Ne pas sauter de prompt si le suivant depend du schema ou des donnees du precedent.
4. Apres chaque prompt: tests, typecheck, build backend, lint mobile, statut Prisma.

Prompts inclus:

- `01-audit-alignement-architecture.md`
- `02-donnees-football-core.md`
- `03-saisons-divisions-calendrier-bots.md`
- `04-effectif-joueurs-attributs-contrats.md`
- `05-tactiques-consignes-individuelles.md`
- `06-moteur-match-deterministe.md`
- `07-live-2d-match-viewer.md`
- `08-changements-tactiques-match.md`
- `09-apres-match-notes-moral.md`
- `10-stamina-momentum-moral.md`
- `11-scenarios-vestiaire.md`
- `12-presse-journal-fanzone.md`
- `13-relations-ententes-tactiques.md`
- `14-entrainement-recuperation-blessures.md`
- `15-mercato-contrats-anti-abus.md`
- `16-finances-stade-sponsors.md`
- `17-jobs-postgresql-saison.md`
- `18-admin-securite-exploitation.md`
- `19-performance-qa-beta.md`

