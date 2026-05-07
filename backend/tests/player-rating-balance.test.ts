import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { normalizePlayerRatings } from '../src/modules/squad/player-rating-balance.js';

describe('normalizePlayerRatings', () => {
  it('compresses old high Wilaya ratings without flattening every player to the cap', () => {
    const normalized = [
      normalizePlayerRatings({
        divisionLevel: 'WILAYA',
        overallCurrent: 61,
        potential: 88,
      }),
      normalizePlayerRatings({
        divisionLevel: 'WILAYA',
        overallCurrent: 64,
        potential: 88,
      }),
      normalizePlayerRatings({
        divisionLevel: 'WILAYA',
        overallCurrent: 70,
        potential: 88,
      }),
    ];

    assert.equal(normalized.every((player) => player.overallCurrent <= 58), true);
    assert.equal(normalized.every((player) => player.potential <= 80), true);
    assert.ok(new Set(normalized.map((player) => player.overallCurrent)).size > 1);
    assert.ok(new Set(normalized.map((player) => player.potential)).size > 1);
    assert.ok(normalized[0]!.overallCurrent < normalized[2]!.overallCurrent);
  });
});
