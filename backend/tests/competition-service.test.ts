import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import { CompetitionService } from '../src/modules/competitions/competition.service.js';
import type {
  CompetitionClub,
  CompetitionRepository,
  MySeason,
} from '../src/modules/competitions/competition.types.js';

function createMemoryCompetitionRepository(): CompetitionRepository {
  const seasonsByUser = new Map<string, MySeason | null>();
  seasonsByUser.set('manager-1', {
    currentMatchday: 1,
    division: {
      clubCount: 14,
      code: 'dz-d1-2026-a',
      id: 'division-1',
      level: 'D1',
      name: 'Division DZ 1',
    },
    nextMatch: {
      awayClubName: 'USM Casbah',
      homeClubName: 'DZ United',
      id: 'fixture-1',
      matchday: 1,
    },
    scheduledMatches: [
      {
        awayClubName: 'USM Casbah',
        homeClubName: 'DZ United',
        id: 'fixture-1',
        matchday: 1,
      },
    ],
    season: {
      code: 'season-2026',
      id: 'season-1',
      name: 'Saison 2026',
    },
    standings: Array.from({ length: 14 }, (_, index) => ({
      clubId: `club-${index + 1}`,
      clubName: index === 0 ? 'DZ United' : `Bot ${index}`,
      drawn: 0,
      goalDifference: 0,
      goalsAgainst: 0,
      goalsFor: 0,
      lost: 0,
      played: 0,
      points: 0,
      position: index + 1,
      won: 0,
    })),
  });
  seasonsByUser.set('manager-2', {
    currentMatchday: 1,
    division: {
      clubCount: 14,
      code: 'dz-d1-2026-b',
      id: 'division-2',
      level: 'D1',
      name: 'Division DZ 1 - Groupe B',
    },
    nextMatch: null,
    scheduledMatches: [],
    season: {
      code: 'season-2026',
      id: 'season-1',
      name: 'Saison 2026',
    },
    standings: [],
  });

  return {
    async ensureMySeason(userId) {
      return seasonsByUser.get(userId) ?? null;
    },
  };
}

describe('CompetitionService', () => {
  it('returns the connected manager season only', async () => {
    const service = new CompetitionService(createMemoryCompetitionRepository());

    const result = await service.getMySeason('manager-1');

    assert.equal(result.division.code, 'dz-d1-2026-a');
    assert.equal(result.division.clubCount, 14);
    assert.equal(result.standings.length, 14);
    assert.equal(result.standings.every((row) => row.points === 0), true);
  });

  it('rejects managers without a club', async () => {
    const service = new CompetitionService(createMemoryCompetitionRepository());

    await assert.rejects(() => service.getMySeason('missing-manager'), (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.statusCode, 404);
      return true;
    });
  });
});
