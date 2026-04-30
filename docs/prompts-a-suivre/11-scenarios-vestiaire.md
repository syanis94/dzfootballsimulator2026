# 11 - Scenarios narratifs et vestiaire vivant

## Prompt

Objectif: creer un moteur de scenarios narratifs pour donner de la vie au vestiaire.

Backend:

1. Ajouter modeles `ScenarioTemplate`, `ScenarioInstance`, `ScenarioChoice`.
2. Scenarios categories: discipline, temps de jeu, rivalite, pression media, blessure, star frustree, jeune prometteur.
3. Conditions de declenchement: moral, forme, temps de jeu, reputation, hasard seed.
4. Cooldowns pour eviter spam.
5. Choix avec effets sur moral, reputation, fatigue, relations.
6. Endpoint `GET /api/scenarios/pending`, `POST /api/scenarios/:id/choose`.

Mobile:

1. Ecran `Vestiaire`.
2. Liste scenarios en attente.
3. Detail narratif et choix.
4. Resultat affiche en francais.

Tests:

1. Trigger conditions.
2. Cooldown.
3. Choix applique une seule fois.
4. Ownership.

## Verification

- Migration Prisma.
- Tests.

