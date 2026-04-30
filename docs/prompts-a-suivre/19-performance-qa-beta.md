# 19 - Performance, UX mobile, accessibilite et beta

## Prompt

Objectif: preparer une beta stable.

Mobile:

1. Revoir tous les ecrans principaux: login, register, OTP, invite, creation club, menu, effectif, tactique, match, finances.
2. Verifier mobile-first: pas de texte coupe, pas de chevauchement, boutons accessibles.
3. Ajouter skeletons/loading states coherents.
4. Ajouter empty states utiles.
5. Ameliorer navigation tabs si necessaire.
6. Verifier accessibilite: labels boutons, contrastes, tailles tactiles.

Backend:

1. Revoir N+1 Prisma et select/include.
2. Ajouter pagination sur listes longues.
3. Ajouter indexes manquants.
4. Verifier logs sans secrets.

QA:

1. Creer `docs/BETA_QA_CHECKLIST.md`.
2. Ajouter seed demo complet.
3. Documenter flux manuel: register, OTP, club, division, effectif, tactique, match, rapport.
4. Tout verifier par commandes.

Tests:

1. Tests existants passent.
2. Ajouter tests manquants sur helpers critiques.
3. Corriger warnings importants.

## Verification

- Mobile: typecheck, test, lint.
- Backend: typecheck, tests, build, Prisma status.
- API health.
- Liste des risques restants.

