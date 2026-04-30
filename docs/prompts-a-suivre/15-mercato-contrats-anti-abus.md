# 15 - Mercato, contrats et anti-abus

## Prompt

Objectif: creer un marche de transferts securise.

Backend:

1. Ajouter `TransferListing`, `TransferOffer`, `ContractOffer`, `TransferWindow`.
2. Budget obligatoire avant offre.
3. Verifier ownership vendeur/acheteur.
4. Anti-abus: prix trop bas/haut flagge, spam offres limite, auto-transfert bloque.
5. Transactions Prisma pour transfert joueur + budget + contrat + audit.
6. Endpoints proteges pour lister, offrir, accepter, refuser.

Mobile:

1. Ecran `Marche`.
2. Recherche joueur, filtre poste/prix.
3. Detail offre.
4. Messages francais.

Tests:

1. Offre valide.
2. Budget insuffisant.
3. Ownership.
4. Audit anti-abus.

## Verification

- Migration.
- Tests.
- Scan SQL brut.

