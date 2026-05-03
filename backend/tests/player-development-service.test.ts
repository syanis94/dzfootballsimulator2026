import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  applyDivisionTransition,
  calculatePlayerMatchDevelopment,
} from '../src/modules/gameplay/player-development-service.js';
import type { DevelopmentPlayer } from '../src/modules/gameplay/player-development-service.js';

describe('player development service', () => {
  it('applies a promotion shock to current rating without lowering base or potential', () => {
    const player = makePlayer({
      adaptationScore: 100,
      overallBase: 63,
      overallCurrent: 63,
      potential: 74,
    });

    const promoted = applyDivisionTransition(player, {
      newDivisionLevel: 'REGIONAL',
      oldDivisionLevel: 'WILAYA',
    });

    assert.equal(promoted.overallCurrent, 52);
    assert.equal(promoted.overallBase, 63);
    assert.equal(promoted.potential, 74);
    assert.equal(promoted.adaptationScore, 0);
    assert.equal(promoted.matchesSincePromotion, 0);
    assert.ok(promoted.ratingTrendTags.includes('↓ Division adaptation'));
  });

  it('recovers a promoted player over good matches without a sudden jump', () => {
    let player = applyDivisionTransition(makePlayer({
      form: 62,
      morale: 72,
      overallBase: 63,
      overallCurrent: 63,
      potential: 74,
    }), {
      newDivisionLevel: 'REGIONAL',
      oldDivisionLevel: 'WILAYA',
    });

    for (let matchIndex = 0; matchIndex < 8; matchIndex += 1) {
      const result = calculatePlayerMatchDevelopment({
        matchRating: 7.2,
        minutesPlayed: 90,
        player,
      });
      assert.ok(result.delta >= -2 && result.delta <= 3);
      player = result.player;
    }

    assert.ok(player.overallCurrent >= 59);
    assert.ok(player.overallCurrent <= 63);
    assert.equal(player.overallBase, 63);
    assert.ok(player.matchesSincePromotion !== null && player.matchesSincePromotion >= 8);
  });

  it('clamps matchday rating changes and mean-reverts unstable current ratings', () => {
    const player = makePlayer({
      form: 50,
      overallBase: 64,
      overallCurrent: 76,
      potential: 80,
    });

    const result = calculatePlayerMatchDevelopment({
      matchRating: 9.8,
      minutesPlayed: 90,
      player,
    });

    assert.ok(result.delta <= 3);
    assert.ok(result.player.overallCurrent <= 79);
    assert.ok(result.components.meanReversion < 0);
  });

  it('lets young high performers grow toward potential but never above it', () => {
    const player = makePlayer({
      age: 20,
      form: 70,
      matchesPlayedThisDivisionCycle: 2,
      morale: 78,
      overallBase: 68,
      overallCurrent: 69,
      potential: 70,
    });

    const result = calculatePlayerMatchDevelopment({
      matchRating: 8.4,
      minutesPlayed: 88,
      player,
    });

    assert.equal(result.player.overallBase, 69);
    assert.ok(result.player.overallCurrent <= 70);
    assert.ok(result.player.ratingTrendTags.includes('↑ Training'));
  });

  it('gently declines older low-minute players on scheduled checkpoints', () => {
    const player = makePlayer({
      age: 35,
      form: 42,
      matchesPlayedThisDivisionCycle: 3,
      overallBase: 67,
      overallCurrent: 67,
      potential: 78,
    });

    const result = calculatePlayerMatchDevelopment({
      matchRating: 5.8,
      minutesPlayed: 18,
      player,
    });

    assert.equal(result.player.overallBase, 66);
    assert.ok(result.player.overallCurrent <= 67);
  });
});

function makePlayer(overrides: Partial<DevelopmentPlayer> = {}): DevelopmentPlayer {
  return {
    adaptationScore: 100,
    age: 25,
    agePeakBand: 'PRIME',
    fatigue: 20,
    form: 50,
    id: 'player-1',
    matchesPlayedThisDivisionCycle: 0,
    matchesSincePromotion: null,
    morale: 60,
    overallBase: 60,
    overallCurrent: 60,
    potential: 72,
    ratingTrendTags: [],
    ...overrides,
  };
}
