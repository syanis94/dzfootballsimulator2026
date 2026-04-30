# 03 - Saisons, divisions, bots et calendrier 38 journees

## Prompt

Objectif: quand un club est cree, il doit rejoindre une division de 20 equipes avec bots, puis recevoir un calendrier aller-retour de 38 journees.

Backend:

1. Creer un module `backend/src/modules/competitions`.
2. Ajouter les modeles Prisma necessaires: `Fixture`, `Match`, `Standing`, et relations avec `Season`, `Division`, `Club`.
3. Implementer un service qui garantit exactement 20 clubs dans une division active.
4. Si un joueur humain rejoint une division incomplete, remplir avec des clubs bots.
5. Generer 380 fixtures pour une division de 20 clubs: 38 journees, aller-retour.
6. Interdire match contre soi-meme.
7. Interdire doublons home/away.
8. Calculer un classement initial a 0 points.
9. Utiliser des transactions Prisma pour creation division + bots + fixtures + standings.
10. Ajouter endpoint protege: `GET /api/competitions/my-season`.

Mobile:

1. Ajouter une zone dans le menu de jeu affichant saison, division, journee actuelle, prochain match.
2. Ajouter etats loading/error/empty en francais.

Tests:

1. 20 equipes exactement.
2. 380 fixtures exactement.
3. Chaque club joue 38 matchs.
4. Pas de doublon.
5. Le club connecte ne voit que sa competition.

## Verification

- Migration Prisma obligatoire.
- Tests backend competition.
- Tests mobile menu.
- Typecheck/build/lint.

