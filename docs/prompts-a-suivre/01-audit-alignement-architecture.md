# 01 - Audit, alignement architecture et documentation projet

## Prompt

Tu travailles sur Football Simulator DZ, un projet existant Expo mobile + Express API + Prisma PostgreSQL.

Objectif: aligner la documentation et les conventions du projet avec le cahier des charges sans refaire ce qui existe deja.

Avant d'agir, lis:

- `docs/prompts-a-suivre/00-regles-globales.md`
- `mobile/package.json`
- `backend/package.json`
- `backend/prisma/schema.prisma`
- les modules `backend/src/modules/auth`, `backend/src/modules/clubs`
- les features `mobile/src/features/auth`, `mobile/src/features/clubs`, `mobile/src/features/home`

Travail a faire:

1. Creer ou mettre a jour `docs/ARCHITECTURE.md`.
2. Creer ou mettre a jour `docs/ROADMAP.md`.
3. Creer ou mettre a jour `docs/DOMAIN_MODEL.md`.
4. Documenter l'etat actuel: auth OTP, invite, club gate, creation club, menu.
5. Documenter les prochains modules: saisons, divisions, calendrier, joueurs, tactiques, match engine, live 2D, morale, scenarios, presse, transferts, finances, jobs, admin.
6. Ajouter une section "Contraintes non negociables": Prisma migrations, pas de SQL brut, textes UI en francais, mobile-first, tests.
7. Ajouter une section "Risques": simulation match trop ambitieuse, jobs saisonniers, triche transferts, performances mobile, ownership.

Ne modifie pas de code metier dans ce prompt, sauf si une documentation reference un fichier inexistant et doit etre corrigee.

## Verification

- Les 3 fichiers docs existent.
- La documentation cite l'architecture reelle du repo.
- Aucun schema DB modifie.
- Executer `npm run typecheck` dans `backend` et `mobile`.

