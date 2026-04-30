import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calculatePlayerOverall } from '../src/modules/squad/player-overall.js';
import type { PlayerAttributes } from '../src/modules/squad/squad.types.js';

const balancedAttributes: PlayerAttributes = {
  agility: 60,
  crossing: 60,
  decisions: 60,
  dribbling: 60,
  finishing: 60,
  handling: 60,
  heading: 60,
  leadership: 60,
  pace: 60,
  passing: 60,
  positioning: 60,
  reflexes: 60,
  setPieces: 60,
  stamina: 60,
  strength: 60,
  tackling: 60,
  technique: 60,
  vision: 60,
  workRate: 60,
};

describe('calculatePlayerOverall', () => {
  it('is deterministic for the same position and attributes', () => {
    const first = calculatePlayerOverall('CM', balancedAttributes);
    const second = calculatePlayerOverall('CM', balancedAttributes);

    assert.equal(first, second);
    assert.equal(first, 60);
  });

  it('weights goalkeeper attributes differently from striker attributes', () => {
    const goalkeeperAttributes: PlayerAttributes = {
      ...balancedAttributes,
      finishing: 25,
      handling: 82,
      positioning: 78,
      reflexes: 85,
    };

    assert.ok(calculatePlayerOverall('GK', goalkeeperAttributes) >= 78);
    assert.ok(calculatePlayerOverall('ST', goalkeeperAttributes) < 55);
  });
});
