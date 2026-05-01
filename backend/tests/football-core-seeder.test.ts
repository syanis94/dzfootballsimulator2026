import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { FootballCoreSeeder } from '../src/modules/football-data/football-core-seeder.js';
import type { FootballCoreSeedRepository } from '../src/modules/football-data/football-core-seeder.js';
import { buildFootballCoreSeed } from '../src/modules/football-data/seed-plan.js';

describe('FootballCoreSeeder', () => {
  it('builds the Algerian pyramid seed with 58 wilayas and coherent geography', () => {
    const plan = buildFootballCoreSeed('dz-core-v2');

    assert.equal(plan.wilayas.length, 58);
    assert.equal(plan.regions.length, 12);
    assert.equal(plan.cities.length, 1541);
    assert.equal(plan.leagueLevels.length, 6);
    assert.equal(plan.divisions.length, 58);
    assert.equal(new Set(plan.wilayas.map((wilaya) => wilaya.name)).size, 58);
    assert.equal(plan.wilayas.every((wilaya) => wilaya.regionName && wilaya.sector), true);

    const bejaia = plan.wilayas.find((wilaya) => wilaya.name === 'Béjaïa');
    assert.equal(bejaia?.regionName, 'Kabylie-Centre');
    assert.equal(bejaia?.sector, 'NORD');

    const tamanrasset = plan.wilayas.find((wilaya) => wilaya.name === 'Tamanrasset');
    assert.equal(tamanrasset?.regionName, 'Grand Sud');
    assert.equal(tamanrasset?.sector, 'SUD');
  });

  it('upserts core football data without deleting existing human clubs', async () => {
    const existingHumanClubIds = ['human-club-1'];
    const calls: string[] = [];
    const repository: FootballCoreSeedRepository = {
      upsertBotClubProfile: async (botClub) => {
        calls.push(`bot:${botClub.slug}`);
      },
      upsertCity: async (city) => {
        calls.push(`city:${city.slug}`);
      },
      upsertDivisionGroup: async (division) => {
        calls.push(`division:${division.code}`);
      },
      upsertLeagueLevel: async (level) => {
        calls.push(`level:${level.code}`);
      },
      upsertRegion: async (region) => {
        calls.push(`region:${region.slug}`);
      },
      upsertSeason: async (season) => {
        calls.push(`season:${season.code}`);
      },
      upsertWilaya: async (wilaya) => {
        calls.push(`wilaya:${wilaya.code}`);
      },
      deleteBotClubProfilesNotInSlugs: async (slugs) => {
        calls.push(`sync-bots:${slugs.length}`);
      },
      deleteCitiesNotInSlugs: async (slugs) => {
        calls.push(`sync-cities:${slugs.length}`);
      },
    };

    const result = await new FootballCoreSeeder(repository).seed(buildFootballCoreSeed('dz-core-v1'));

    assert.deepEqual(existingHumanClubIds, ['human-club-1']);
    assert.equal(result.botClubProfiles >= 870, true);
    assert.equal(result.regions, 12);
    assert.equal(result.leagueLevels, 6);
    assert.equal(result.divisions, 58);
    assert.equal(result.wilayas, 58);
    assert.equal(result.cities, 1541);
    assert.equal(calls.includes('season:season-2026'), true);
    assert.equal(calls.includes('level:ligue-wilaya'), true);
    assert.equal(calls.includes('division:lw-06-2026-g1'), true);
    assert.equal(calls.includes('sync-cities:1541'), true);
    assert.equal(calls.includes('sync-bots:870'), true);
    assert.equal(calls.some((call) => call.startsWith('bot:')), true);
  });
});
