# Domain model - Football Simulator DZ

Ce document decrit le domaine metier cible en partant du schema actuel.

## Etat actuel du modele

Le schema Prisma contient actuellement:

`User` represente un manager. Il peut etre `REGISTERED` ou `GUEST`. Un utilisateur inscrit possede un email, un hash de mot de passe et un statut `emailVerified`. Un invite n'a pas d'email ni de mot de passe, mais possede un nom de manager.

`OtpCode` represente un challenge OTP pour inscription ou login. Le code est stocke sous forme hashee, avec nombre d'essais, expiration et consommation.

`Club` represente le club cree par un manager. Il appartient a un unique `User` via `ownerId`. Il contient nom du club, nom du stade, nom des ultras, wilaya, ville, ecusson, maillot domicile et maillot exterieur.

Relations actuelles:

- Un `User` peut avoir un seul `Club`.
- Un `User` peut avoir plusieurs `OtpCode`.
- Un `Club` appartient a un seul `User`.

## Authentification et session

Un manager inscrit passe par:

1. Register: managerName, email, password.
2. OTP register.
3. Token JWT.

Un manager existant passe par:

1. Login: email, password.
2. OTP login.
3. Token JWT.

Un invite passe par:

1. Nom de manager.
2. Creation user `GUEST`.
3. Token JWT.

Le mobile stocke le token dans le stockage securise disponible, puis appelle les routes protegees avec `Authorization: Bearer <token>`.

## Club et onboarding

Apres authentification, le mobile appelle `GET /api/clubs/me`.

Si aucun club n'existe, le joueur doit creer son club. Le wizard actuel collecte:

- nom du club,
- nom du stade,
- nom des ultras,
- wilaya,
- ville,
- ecusson,
- maillot domicile,
- maillot exterieur.

Si le club existe, le joueur entre dans le menu de jeu.

## Competition cible

Les prochains modeles devront introduire:

`Season`: saison active, dates, statut, numero de semaine ou journee.

`Division`: groupe de 14 clubs, niveau, region optionnelle, saison liee.

`Fixture`: match planifie avec journee, domicile, exterieur, date logique et statut.

`Match`: match simule ou a simuler, score, statistiques et lien fixture.

`Standing`: classement par club dans une division: points, victoires, nuls, defaites, buts pour, buts contre, difference.

Regle cible: une division de 14 equipes produit 26 journees et 182 fixtures.

## Joueurs et effectif cible

`Player` devra representer un joueur avec:

- identite: nom, age, nationalite, position, pied prefere.
- attributs techniques: passe, tir, dribble, centre, tacle.
- attributs physiques: vitesse, endurance, puissance, agilite.
- attributs mentaux: decision, sang-froid, placement, agressivite, leadership.
- attributs gardien si poste gardien.
- potentiel, forme, moral, fatigue, stamina.
- personnalite: leader, ambitieux, professionnel, sensible, rebelle, star, jeune prometteur.

`PlayerContract` devra gerer salaire, fin de contrat, valeur et clauses.

L'overall doit etre calcule par service selon position, pas forcement stocke.

## Tactique cible

`Tactic` represente la tactique active d'un club.

Elle contient:

- formation,
- mentalite,
- pressing,
- tempo,
- largeur,
- ligne defensive,
- style de passes.

`TacticSlot` associe un joueur a une position sur terrain.

`TacticPlayerInstruction` represente les consignes individuelles: rester derriere, monter, presser, marquer serre, jouer dur, tirer de loin, attaquer profondeur, jouer pivot, relancer court ou long selon poste.

## Match engine cible

Le moteur match doit etre separe en deux couches.

La couche logique serveur decide ce qui se passe: score, evenements, xG, statistiques, notes, fatigue, blessures et cartons.

La couche visuelle mobile affiche ce qui est deja decide: terrain 2D, joueurs en cercles, ballon, commentaires, vitesse et pause tactique.

Le moteur logique doit etre deterministe: meme seed et memes entrees donnent le meme resultat.

## Live 2D cible

`MatchTick` ou equivalent devra contenir:

- minute/seconde,
- positions simplifiees joueurs,
- position ballon,
- possession,
- phase de jeu,
- commentaire,
- stamina visible,
- evenement optionnel.

Le client ne doit pas simuler le resultat. Il rejoue une timeline produite ou derivee cote serveur.

## Moral, stamina et momentum

Le cahier des charges distingue:

- stamina: energie pendant le match, varie vite.
- fatigue pre-match: accumulation hebdomadaire, influence stamina de depart et blessure.
- moral: etat psychologique persistant, varie lentement.
- momentum: dynamique de match ou periode, bornee et temporaire.

Tous ces scores doivent rester bornes entre 0 et 100 ou dans une plage explicitement documentee.

## Vestiaire et scenarios

`ScenarioTemplate` decrit un scenario possible: categorie, conditions, cooldown, texte, choix et effets.

`ScenarioInstance` represente un scenario declenche pour un club ou joueur.

Exemples cibles: joueur sorti en boite, star frustree, jeune demande temps de jeu, critique publique de tactique, sponsor inquiet, presse agressive.

Regle cible: maximum un scenario majeur par semaine et cooldown par categorie.

## Presse et image publique

`NewsArticle` represente un article du journal de division.

`Interview` represente une question media avec choix de reponse.

`FanPost` represente une reaction FanZone.

`ManagerReputation` mesure l'image publique: prudent, ambitieux, provocateur, diplomate ou sous pression selon les choix.

## Relations et ententes

`PlayerRelationship` cible les relations entre joueurs: amitie, tension, rivalite, mentorat.

`TacticalChemistry` cible les ententes par duo ou ligne: defense centrale, couloir, milieu, attaque.

Ces valeurs doivent influencer legerement le match, sans dominer les attributs.

## Entrainement et blessures

`TrainingPlan` et `TrainingSession` representent la semaine d'entrainement.

Les focus cibles sont physique, tactique, technique, recuperation et cohesion.

`Injury` represente type, severite, duree et indisponibilite.

L'intensite augmente progression et fatigue, mais augmente aussi le risque de blessure.

## Transferts et contrats

`TransferListing`, `TransferOffer` et `ContractOffer` devront gerer le mercato.

Regles essentielles:

- verifier budgets,
- verifier ownership,
- interdire auto-transfert,
- journaliser offres suspectes,
- utiliser transactions pour joueur, budget, contrat et audit.

## Finances

`ClubFinance` represente le solde courant.

`LedgerEntry` represente une ecriture financiere immuable.

`SponsorDeal` et `StadiumUpgrade` representent les revenus et investissements.

Tous les montants doivent etre en entiers et affiches en DZD.

## Jobs et admin

`JobRun` et `JobLock` devront permettre des jobs PostgreSQL idempotents.

Jobs cibles:

- simuler journee,
- appliquer finances hebdomadaires,
- generer scenarios,
- generer articles,
- avancer saison,
- traiter mercato.

`AuditLog` devra tracer actions critiques, refus cross-club, operations admin et anti-abus.

## Contraintes non negociables

- Prisma uniquement pour la DB.
- Migration Prisma a chaque changement de schema.
- Pas de SQL brut.
- UI visible en francais.
- Ownership obligatoire.
- Tests sur logique pure et flows critiques.
- Transactions pour operations multi-modeles.

## Risques metier

Le moteur match doit rester comprehensible et testable. Le live 2D doit afficher une abstraction, pas essayer de reproduire un vrai match 3D.

Les scenarios et la presse peuvent devenir trop frequents. Les cooldowns et limites hebdomadaires doivent etre modelises.

Les transferts et finances exigent des controles anti-abus des leur introduction.

Les relations et ententes doivent rester des modificateurs legers pour eviter un systeme impossible a equilibrer.
