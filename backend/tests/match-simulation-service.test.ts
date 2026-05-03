import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import { MatchSimulationService } from '../src/modules/match-engine/match-simulation.service.js';
import type {
  MatchSimulationRepository,
  SimulatableFixture,
  StoredMatchSimulation,
} from '../src/modules/match-engine/match-simulation.types.js';

describe('MatchSimulationService', () => {
  it('simulates the next manager match and returns score plus core stats', async () => {
    const repository = createMemoryRepository();
    const service = new MatchSimulationService(repository);

    const result = await service.simulateNextMatch('manager-1');

    assert.equal(result.fixtureId, 'fixture-1');
    assert.equal(result.score.home >= 0, true);
    assert.equal(result.score.away >= 0, true);
    assert.equal(result.stats.home.shots >= result.stats.home.shotsOnTarget, true);
    assert.equal(result.stats.away.shots >= result.stats.away.shotsOnTarget, true);
    assert.equal(repository.saved?.match.status, 'FINISHED');
    assert.equal(repository.saved?.standingDeltas.home.played, 1);
    assert.equal(repository.saved?.standingDeltas.away.played, 1);
    assert.equal(repository.saved?.events.length, result.events.length);
  });

  it('publishes an El Heddaf headline when a manager player is elected man of the match', async () => {
    const repository = createMemoryRepository({
      fixture: {
        ...baseFixture,
        away: buildClub('away-club', 'Mouloudia de Jijel', 45, 35, 80),
        home: buildClub('home-club', 'Union de Béjaïa', 92, 95, 0),
        managerClubId: 'home-club',
      },
    });
    const headlines: unknown[] = [];
    const service = new MatchSimulationService(repository, {
      async publishPlayerHeadline(input) {
        headlines.push(input);
      },
    });

    await service.simulateNextMatch('manager-1');

    assert.equal(headlines.length, 1);
    assert.deepEqual(headlines[0], {
      clubId: 'home-club',
      clubName: 'Union de Béjaïa',
      divisionId: 'division-1',
      playerName: 'Union de Béjaïa 2',
      type: 'PLAYER_MOTM',
    });
  });

  it('rejects an already finished match instead of resimulating it', async () => {
    const repository = createMemoryRepository({
      fixture: {
        ...baseFixture,
        hasFinishedMatch: true,
        status: 'PLAYED',
      },
    });
    const service = new MatchSimulationService(repository);

    await assert.rejects(() => service.simulateNextMatch('manager-1'), (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.code, 'MATCH_ALREADY_PLAYED');
      return true;
    });
  });

  it('requires a pre-match interview before simulating a manager match', async () => {
    const repository = createMemoryRepository({ preMatchInterviewSubmitted: false });
    const service = new MatchSimulationService(
      repository,
      undefined,
      () => new Date('2026-05-06T18:49:00.000Z'),
    );

    await assert.rejects(() => service.simulateNextMatch('manager-1'), (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.code, 'PRE_MATCH_INTERVIEW_REQUIRED');
      return true;
    });
  });

  it('allows simulation after the pre-match conference deadline if it was missed', async () => {
    const repository = createMemoryRepository({ preMatchInterviewSubmitted: false });
    const service = new MatchSimulationService(
      repository,
      undefined,
      () => new Date('2026-05-06T18:51:00.000Z'),
    );

    const result = await service.simulateNextMatch('manager-1');

    assert.equal(result.fixtureId, 'fixture-1');
    assert.equal(repository.saved?.match.status, 'FINISHED');
  });
});

const baseFixture: SimulatableFixture = {
  away: buildClub('away-club', 'Mouloudia de Jijel', 61, 58, 35),
  awayClubId: 'away-club',
  competitionType: 'CHAMPIONSHIP',
  cupRound: null,
  cupRoundName: null,
  cupTieNumber: null,
  cupWinnerClubId: null,
  divisionId: 'division-1',
  hasFinishedMatch: false,
  home: buildClub('home-club', 'Union de Béjaïa', 64, 72, 18),
  homeClubId: 'home-club',
  id: 'fixture-1',
  managerClubId: 'home-club',
  matchday: 1,
  scheduledAt: new Date('2026-05-06T19:00:00.000Z'),
  seasonId: 'season-1',
  status: 'SCHEDULED',
};

function createMemoryRepository(options: { fixture?: SimulatableFixture; preMatchInterviewSubmitted?: boolean } = {}) {
  const fixture = options.fixture ?? baseFixture;
  const repository: MatchSimulationRepository & { saved?: StoredMatchSimulation } = {
    async findNextFixtureForManager(userId) {
      assert.equal(userId, 'manager-1');
      return fixture;
    },
    async hasSubmittedMatchInterview(clubId, fixtureId, stage) {
      assert.equal(clubId, fixture.managerClubId);
      assert.equal(fixtureId, fixture.id);
      assert.equal(stage, 'PRE_MATCH');
      return options.preMatchInterviewSubmitted ?? true;
    },
    async saveSimulation(simulation) {
      repository.saved = simulation;
      return simulation.publicResult;
    },
  };

  return repository;
}

function buildClub(id: string, name: string, overall: number, morale: number, fatigue: number) {
  return {
    id,
    name,
    players: Array.from({ length: 11 }, (_, index) => ({
      fatigue,
      id: `${id}-player-${index + 1}`,
      morale,
      name: `${name} ${index + 1}`,
      overall: overall + (index % 4),
      position: index === 0 ? 'GK' : index < 5 ? 'DF' : index < 8 ? 'MF' : 'FW',
    })),
    tactic: {
      mentality: 'BALANCED',
      pressing: 'HIGH',
      tempo: 'NORMAL',
    },
  } satisfies SimulatableFixture['home'];
}
