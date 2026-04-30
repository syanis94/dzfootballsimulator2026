# 06 - Moteur de match logique deterministe

## Prompt

Objectif: creer un moteur de match serveur deterministe, sans live UI dans cette etape.

Backend:

1. Creer module `backend/src/modules/match-engine`.
2. Le moteur prend: equipes, joueurs, tactiques, fatigue, moral, home advantage, seed.
3. Le moteur retourne: score, stats, xG, possession, tirs, tirs cadres, fautes, cartons, blessures possibles, notes joueurs, evenements.
4. Meme seed + memes entrees = meme resultat.
5. Match deja termine impossible a resimuler.
6. Mettre a jour standings en transaction.
7. Stocker les evenements match pour usage futur live 2D.
8. Ne pas faire une IA 3D; rester manager logique.

Tests:

1. Determinisme.
2. Classement correct apres victoire/nul/defaite.
3. Pas de resimulation.
4. Evenements coherents avec score.
5. Fatigue/moral influencent sans casser l'equilibre.

Mobile:

1. Ajouter bouton ou entree "Simuler prochain match" si un prochain match existe.
2. Afficher resultat simple et stats principales.

## Verification

- Migration Prisma si modeles match/evenements changent.
- Tests backend moteur.
- Tests mobile basiques.

