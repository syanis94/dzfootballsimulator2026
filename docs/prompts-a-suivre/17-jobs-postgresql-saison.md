# 17 - Jobs PostgreSQL et automatisation saison

## Prompt

Objectif: automatiser journees, saisons, finances, scenarios et medias sans Redis obligatoire.

Backend:

1. Ajouter `JobRun` et `JobLock`.
2. Jobs idempotents: simuler journee, appliquer finances hebdo, generer scenarios, generer journal, avancer saison.
3. Lock DB pour eviter double execution.
4. Retry limite et logs.
5. Endpoint admin ou dev pour lancer job manuellement en local.
6. Ne jamais dupliquer match, article, finance ou scenario si job relance.

Mobile:

1. Afficher progression saison dans menu.
2. Ajouter message clair si journee en traitement.

Tests:

1. Relancer job deux fois ne duplique rien.
2. Lock empeche concurrence.
3. Erreur loguee.
4. Saison avance correctement.

## Verification

- Migration.
- Tests integration backend.

