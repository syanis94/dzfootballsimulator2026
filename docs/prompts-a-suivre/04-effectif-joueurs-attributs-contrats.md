# 04 - Effectif, joueurs, attributs, contrats et progression

## Prompt

Objectif: chaque club doit avoir un effectif jouable avec attributs, potentiel, moral, fatigue, contrat et valeur.

Backend:

1. Completer le modele `Player` avec attributs techniques, physiques, mentaux et gardien.
2. Ajouter overall calcule cote service, pas stocke si inutile.
3. Ajouter `PlayerStatus`: disponible, blesse, suspendu, fatigue, reserve.
4. Ajouter contrats: salaire, date fin, valeur, clause optionnelle.
5. Generer un effectif initial pour un club humain apres creation si absent.
6. Generer des effectifs bots coherents.
7. Ajouter endpoint protege `GET /api/squad/me`.
8. Ajouter endpoint protege `PATCH /api/squad/players/:id/status` seulement si utile, avec ownership strict.

Mobile:

1. Ajouter onglet ou entree menu `Effectif`.
2. Afficher joueurs par poste, overall, age, moral, fatigue, salaire.
3. Ajouter filtres poste/statut.
4. Afficher fiche joueur simple.
5. Tout texte en francais.

Tests:

1. Generation effectif equilibree par poste.
2. Overall deterministe.
3. Ownership: impossible de lire/modifier joueur d'un autre club.
4. UI affiche les joueurs et etats vides.

## Verification

- Migration si schema change.
- Tests backend et mobile.
- Typecheck/build/lint.

