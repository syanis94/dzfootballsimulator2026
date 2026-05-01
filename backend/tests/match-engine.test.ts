import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { simulateMatch } from '../src/modules/match-engine/match-engine.js';
import type { MatchEngineInput, MatchEngineTeam } from '../src/modules/match-engine/match-engine.types.js';

describe('simulateMatch', () => {
  it('returns the same logical match result for the same seed and inputs', () => {
    const input = buildEngineInput('derby-constantine-2026');

    const first = simulateMatch(input);
    const second = simulateMatch(input);

    assert.deepEqual(second, first);
    assert.equal(first.events.filter((event) => event.type === 'GOAL').length, first.score.home + first.score.away);
    assert.equal(first.stats.home.shotsOnTarget <= first.stats.home.shots, true);
    assert.equal(first.stats.away.shotsOnTarget <= first.stats.away.shots, true);
    assert.equal(first.stats.home.possession + first.stats.away.possession, 100);
    assert.equal(first.playerRatings.length, input.home.players.length + input.away.players.length);
  });

  it('keeps score and events coherent for future live 2D usage', () => {
    const result = simulateMatch(buildEngineInput('events-live-2d'));
    const homeGoals = result.events.filter((event) => event.type === 'GOAL' && event.clubId === 'home').length;
    const awayGoals = result.events.filter((event) => event.type === 'GOAL' && event.clubId === 'away').length;

    assert.equal(homeGoals, result.score.home);
    assert.equal(awayGoals, result.score.away);
    assert.equal(result.events.every((event) => event.minute >= 1 && event.minute <= 90), true);
    assert.equal(result.events.every((event) => event.description.length > 0), true);
  });

  it('lets fatigue and moral influence the balance without exploding the score', () => {
    const neutral = simulateMatch(buildEngineInput('same-seed-balance'));
    const tilted = simulateMatch(
      buildEngineInput('same-seed-balance', {
        awayFatigue: 88,
        awayMorale: 24,
        homeFatigue: 8,
        homeMorale: 86,
      }),
    );

    assert.equal(tilted.stats.home.xG > neutral.stats.home.xG, true);
    assert.equal(tilted.stats.away.xG < neutral.stats.away.xG, true);
    assert.equal(tilted.score.home <= 6, true);
    assert.equal(tilted.score.away <= 6, true);
  });
});

function buildEngineInput(
  seed: string,
  overrides: {
    awayFatigue?: number;
    awayMorale?: number;
    homeFatigue?: number;
    homeMorale?: number;
  } = {},
): MatchEngineInput {
  return {
    away: buildTeam('away', 'Nasr Oran Sud', 66, overrides.awayMorale ?? 62, overrides.awayFatigue ?? 28),
    home: buildTeam('home', 'Amizour FC', 67, overrides.homeMorale ?? 64, overrides.homeFatigue ?? 24),
    homeAdvantage: 5,
    seed,
  };
}

function buildTeam(
  id: string,
  name: string,
  overall: number,
  morale: number,
  fatigue: number,
): MatchEngineTeam {
  return {
    id,
    name,
    tactic: {
      mentality: 'BALANCED',
      pressing: 'HIGH',
      tempo: 'NORMAL',
    },
    players: Array.from({ length: 11 }, (_, index) => ({
      fatigue,
      id: `${id}-player-${index + 1}`,
      morale,
      name: `${name} ${index + 1}`,
      overall: overall + (index % 3) - 1,
      position: index === 0 ? 'GK' : index < 5 ? 'DF' : index < 8 ? 'MF' : 'FW',
    })),
  };
}
