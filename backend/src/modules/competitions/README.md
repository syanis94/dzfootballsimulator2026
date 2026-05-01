# competitions

Module responsable de l'affectation du club connecte a une division active, du remplissage avec clubs bots, du calendrier aller-retour et du classement initial.

Invariants:

- Une division jouable contient 14 clubs.
- Une saison de 14 clubs contient 26 journees et 182 matchs joues, sans bye.
- Aucun match contre soi-meme.
- Chaque paire joue deux fois: une fois domicile, une fois exterieur.
- Le classement initial est cree a zero point.
