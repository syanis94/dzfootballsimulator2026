import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import { CompetitionService } from '../src/modules/competitions/competition.service.js';
import type {
  CompetitionClub,
  CompetitionRepository,
  MySeason,
  MySeasonScheduledMatch,
} from '../src/modules/competitions/competition.types.js';

function createSeasonMatch(overrides: Partial<MySeasonScheduledMatch> = {}): MySeasonScheduledMatch {
  return {
    awayClubId: 'club-away',
    awayClubName: 'USM Casbah',
    awayManagerName: 'Abdelkader Belaid',
    awayScore: null,
    awayStarters: [],
    awayTeamOverall: 61,
    competitionType: 'CHAMPIONSHIP',
    cupRound: null,
    cupRoundName: null,
    homeClubId: 'club-home',
    homeClubName: 'DZ United',
    homeManagerName: 'Manager 1',
    homeScore: null,
    homeStarters: [],
    homeTeamOverall: 66,
    id: 'fixture-1',
    isCurrentUserMatch: true,
    matchday: 1,
    playedAt: null,
    scheduledAt: '2026-05-06T19:00:00.000Z',
    stats: null,
    status: 'SCHEDULED',
    substitutions: [],
    summaryEvents: [],
    ...overrides,
  };
}

function createMemoryCompetitionRepository(): CompetitionRepository {
  const seasonsByUser = new Map<string, MySeason | null>();
  seasonsByUser.set('manager-1', {
    currentMatchday: 1,
    division: {
      clubCount: 14,
      code: 'dz-d1-2026-a',
      id: 'division-1',
      level: 'WILAYA',
      name: 'Ligue Wilaya Alger — Groupe 1',
      regionName: 'Nord-Centre',
      sector: 'NORD',
      wilayaName: 'Alger',
    },
    nextMatch: createSeasonMatch(),
    recentForm: ['V', 'N', 'D'],
    scheduledMatches: [
      createSeasonMatch(),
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
      isCurrentUserClub: index === 0,
      isPromotionZone: index < 3,
      isRelegationZone: false,
      won: 0,
    })),
  });
  seasonsByUser.set('manager-2', {
    currentMatchday: 1,
    division: {
      clubCount: 14,
      code: 'dz-d1-2026-b',
      id: 'division-2',
      level: 'WILAYA',
      name: 'Ligue Wilaya Oran — Groupe 1',
      regionName: 'Nord-Ouest',
      sector: 'OUEST',
      wilayaName: 'Oran',
    },
    nextMatch: null,
    recentForm: [],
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
    assert.equal(result.standings.filter((row) => row.isPromotionZone).length, 3);
    assert.equal(result.standings.some((row) => row.isCurrentUserClub), true);
    assert.deepEqual(result.recentForm, ['V', 'N', 'D']);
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
