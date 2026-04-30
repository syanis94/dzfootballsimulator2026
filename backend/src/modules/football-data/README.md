# football-data

Module backend pour les donnees football stables avant la saison: wilayas, villes, profils de clubs bots, saison active, division de depart, positions et validation d'attributs joueurs.

Le module ne supprime pas de clubs existants. Le seed fonctionne par `upsert` Prisma et reste reproductible a partir du plan `buildFootballCoreSeed('dz-core-v1')`.

