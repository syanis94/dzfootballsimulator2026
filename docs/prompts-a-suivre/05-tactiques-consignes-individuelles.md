# 05 - Tactiques, formations et consignes individuelles

## Prompt

Objectif: creer un module tactique complet mais raisonnable pour un jeu manager mobile.

Backend:

1. Ajouter modeles `Tactic`, `TacticPlayerInstruction`, `TacticSlot`.
2. Supporter formations de base: 4-4-2, 4-3-3, 4-2-3-1, 3-5-2, 5-3-2.
3. Ajouter consignes collectives: mentalite, pressing, tempo, largeur, ligne defensive, style passes.
4. Ajouter consignes individuelles par poste selon le cahier: marquage, pressing, projections, passes, tirs, soutien.
5. Valider qu'un joueur appartient au club.
6. Valider qu'un joueur n'est pas place deux fois.
7. Endpoint `GET /api/tactics/me`, `PUT /api/tactics/me`.

Mobile:

1. Ajouter ecran `Tactique`.
2. Terrain 2D simple mobile-first avec slots.
3. Selection formation.
4. Edition consignes collectives et individuelles.
5. Sauvegarde avec feedback francais.

Tests:

1. Validation formation.
2. Sauvegarde/rechargement.
3. Ownership.
4. UI affiche terrain et controles.

## Verification

- Migration Prisma.
- Tests.
- Pas de logique tactique complexe dans les composants.

