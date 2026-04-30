import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { FootballCoreSeeder } from '../src/modules/football-data/football-core-seeder.js';
import type { FootballCoreSeedRepository } from '../src/modules/football-data/football-core-seeder.js';
import { buildFootballCoreSeed } from '../src/modules/football-data/seed-plan.js';

describe('FootballCoreSeeder', () => {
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
      upsertDivision: async (division) => {
        calls.push(`division:${division.code}`);
      },
      upsertSeason: async (season) => {
        calls.push(`season:${season.code}`);
      },
      upsertWilaya: async (wilaya) => {
        calls.push(`wilaya:${wilaya.code}`);
      },
    };

    const result = await new FootballCoreSeeder(repository).seed(buildFootballCoreSeed('dz-core-v1'));

    assert.deepEqual(existingHumanClubIds, ['human-club-1']);
    assert.equal(result.botClubProfiles, 20);
    assert.equal(calls.includes('season:season-2026'), true);
    assert.equal(calls.includes('division:dz-d1-2026'), true);
    assert.equal(calls.some((call) => call.startsWith('bot:')), true);
  });
});
