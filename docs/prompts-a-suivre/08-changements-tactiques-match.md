# 08 - Changements tactiques et substitutions pendant match

## Prompt

Objectif: permettre au manager de faire des changements pendant le live ou avant simulation partielle.

Backend:

1. Ajouter `TacticalChange` et `Substitution`.
2. Limiter substitutions selon regles choisies.
3. Journaliser minute, auteur, ancienne tactique, nouvelle tactique.
4. Empêcher changement apres match termine.
5. Recalculer l'impact uniquement apres la minute du changement.

Mobile:

1. Depuis le live, ouvrir panneau tactique.
2. Changer mentalite, pressing, tempo.
3. Faire remplacement joueur.
4. Afficher erreurs en francais: joueur deja sorti, limite atteinte, match termine.

Tests:

1. Limites substitutions.
2. Changement logue.
3. Ownership.
4. Impact applique apres minute.

## Verification

- Migration Prisma.
- Tests service + UI.

