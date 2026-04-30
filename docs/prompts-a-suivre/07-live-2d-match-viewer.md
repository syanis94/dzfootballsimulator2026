# 07 - Live 2D match viewer

## Prompt

Objectif: creer une visualisation 2D mobile du match basee sur des ticks/evenements stockes.

Backend:

1. Ajouter ou completer `MatchTick` si necessaire.
2. Generer une timeline lisible a partir du resultat logique: positions simplifiees joueurs, ballon, phase, commentaire.
3. Endpoint protege `GET /api/matches/:id/live`.
4. Le client ne doit voir que les matchs de son club.

Mobile:

1. Creer ecran `Match Live`.
2. Terrain 2D plein ecran ou presque, mobile-first.
3. Joueurs en cercles, ballon visible, score, minute, commentaires.
4. Controles pause, x1, x2, x4.
5. Etat fin de match avec bouton rapport.
6. Animations legeres et performantes.

Tests:

1. Timeline triee et complete.
2. Ownership match.
3. UI rend terrain, score, vitesse.

## Verification

- Verifier visuellement mobile et web Expo si possible.
- Typecheck/test/lint.

