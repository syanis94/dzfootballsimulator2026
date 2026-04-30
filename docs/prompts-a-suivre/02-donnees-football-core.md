# 02 - Donnees football core et seed de base

## Prompt

Objectif: poser les donnees football indispensables avant la saison: wilayas, villes, clubs bots, divisions, joueurs types, positions et attributs.

Conserve l'existant: ne casse pas `User`, `OtpCode`, `Club`, l'auth OTP, le mode invite, ni le club gate.

Backend a faire:

1. Ajouter les enums Prisma necessaires: `PlayerPosition`, `PreferredFoot`, `PlayerPersonality`, `ClubKind`, `DivisionLevel`.
2. Ajouter les modeles de base si absents: `Division`, `Season`, `Player`, `PlayerContract`, `BotClubProfile`.
3. Relier `Club` a une division active quand ce sera disponible, sans casser les clubs existants.
4. Ajouter un module `backend/src/modules/football-data` pour les constantes Algerie: wilayas, villes, noms bots, noms stades, noms ultras.
5. Ajouter un seed reproductible qui cree au moins:
   - les wilayas/villes supportees,
   - une saison active,
   - une division de depart,
   - des profils de clubs bots.
6. Chaque operation DB passe par Prisma.
7. Creer une migration Prisma.

Tests a ajouter:

1. Test de seed deterministe: meme seed = memes noms/identifiants logiques.
2. Test de validation des positions et attributs joueur.
3. Test que les clubs existants ne sont pas supprimes.

Mobile:

1. Ne change pas encore l'UI principale.
2. Si tu exposes des constantes cote mobile, mets-les dans `mobile/src/features/football-data`.

## Verification

- `npx prisma migrate dev --name football_core_data`
- `npx prisma migrate status`
- Backend typecheck/build/tests.
- Scan anti SQL brut.

