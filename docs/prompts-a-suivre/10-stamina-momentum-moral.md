# 10 - Stamina, momentum et moral systemique

## Prompt

Objectif: relier stamina, momentum et moral au gameplay sans rendre le systeme opaque.

Backend:

1. Definir formules documentees pour stamina, fatigue, moral, confiance, momentum.
2. Ajouter services purs testables.
3. Fatigue evolue avec matchs, entrainement, repos.
4. Moral evolue avec resultats, temps de jeu, reactions, scenarios.
5. Momentum influence le match mais reste borne.

Mobile:

1. Afficher indicateurs simples dans effectif et menu.
2. Ajouter explications courtes en francais via labels ou details.

Tests:

1. Bornes 0-100.
2. Pas de valeur negative.
3. Repos reduit fatigue.
4. Resultats influencent moral.

## Verification

- Tests unitaires des formules.
- Typecheck/test/lint.

