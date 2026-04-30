# 13 - Relations joueurs et ententes tactiques

## Prompt

Objectif: ajouter des relations entre joueurs qui influencent tactique, moral et performance.

Backend:

1. Ajouter `PlayerRelationship` avec type: amitie, rivalite, mentorat, tension.
2. Ajouter `TacticalChemistry` entre paires ou lignes: defense, milieu, attaque.
3. Relations evoluent via matchs, scenarios, temps de jeu.
4. Impact borne sur moteur de match.

Mobile:

1. Dans fiche joueur, afficher relations importantes.
2. Dans tactique, afficher alertes entente faible/forte.

Tests:

1. Relation unique par paire.
2. Evolution bornee.
3. Impact moteur match limite.
4. Ownership.

## Verification

- Migration.
- Tests.

