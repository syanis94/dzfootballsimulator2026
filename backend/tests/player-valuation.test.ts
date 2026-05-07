import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  calculatePlayerValueMinor,
  normalizePlayerReleaseClauseMinor,
  normalizePlayerValueMinor,
} from '../src/modules/squad/player-valuation.js';
import { generateInitialSquad } from '../src/modules/squad/squad-generator.js';

describe('player valuation', () => {
  it('keeps a normal Wilaya transfer target inside a beginner transfer budget', () => {
    const valueMinor = calculatePlayerValueMinor({
      age: 24,
      divisionLevel: 'WILAYA',
      overallCurrent: 61,
      potential: 72,
    });

    assert.ok(valueMinor >= 1_000_000);
    assert.ok(valueMinor <= 4_200_000);
  });

  it('keeps generated starting squads affordable for early game transfers', () => {
    const squad = generateInitialSquad({
      clubId: 'club-1',
      clubKind: 'HUMAN',
      clubName: 'Bejaia FC',
    });
    const values = squad.map((player) => player.contract.valueMinor);

    assert.ok(Math.min(...values) <= 3_500_000);
    assert.ok(Math.max(...values) <= 7_500_000);
  });

  it('scales values upward for higher divisions without breaking Wilaya economy', () => {
    const wilayaValue = calculatePlayerValueMinor({
      age: 25,
      divisionLevel: 'WILAYA',
      overallCurrent: 66,
      potential: 76,
    });
    const nationalValue = calculatePlayerValueMinor({
      age: 25,
      divisionLevel: 'NATIONAL2',
      overallCurrent: 66,
      potential: 76,
    });

    assert.ok(nationalValue > wilayaValue);
    assert.ok(wilayaValue < 5_000_000);
  });

  it('normalizes legacy oversized Wilaya contract values', () => {
    const valueMinor = normalizePlayerValueMinor({
      age: 22,
      currentValueMinor: 80_000_000,
      divisionLevel: 'WILAYA',
      overallCurrent: 64,
      potential: 72,
    });
    const releaseClauseMinor = normalizePlayerReleaseClauseMinor({
      currentReleaseClauseMinor: 150_000_000,
      valueMinor,
    });

    assert.ok(valueMinor <= 4_500_000);
    assert.ok(releaseClauseMinor <= Math.round(valueMinor * 1.8));
  });
});
