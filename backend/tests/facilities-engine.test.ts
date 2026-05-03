import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  FACILITY_TYPES,
  buildFacilityView,
  calculateFacilityUpgrade,
  getFacilityDefinition,
} from '../src/modules/facilities/facilities-engine.js';

describe('facilities engine', () => {
  it('starts with the four core facilities and no recruitment cell', () => {
    assert.deepEqual(FACILITY_TYPES, ['STADIUM', 'INFIRMARY', 'TRAINING_CENTER', 'ACADEMY']);
    assert.equal(FACILITY_TYPES.includes('SCOUTING' as never), false);
  });

  it('builds a level 1 stadium view with a deterministic next upgrade', () => {
    const view = buildFacilityView({
      budgetMinor: 500_000,
      level: 1,
      type: 'STADIUM',
    });

    assert.equal(view.level, 1);
    assert.equal(view.maxLevel, 10);
    assert.equal(view.canUpgrade, true);
    assert.equal(view.upgradeCostMinor, 180_000);
    assert.equal(view.effectLabel, '1 500 places · entretien 15 000 DZD');
    assert.equal(view.nextEffectLabel, '2 200 places · entretien 22 000 DZD');
  });

  it('prevents upgrades above level 10 and marks insufficient budget', () => {
    const maxed = calculateFacilityUpgrade({
      budgetMinor: 5_000_000,
      level: 10,
      type: 'TRAINING_CENTER',
    });
    const expensive = calculateFacilityUpgrade({
      budgetMinor: 1_000,
      level: 2,
      type: 'ACADEMY',
    });

    assert.equal(maxed.canUpgrade, false);
    assert.equal(maxed.upgradeCostMinor, null);
    assert.equal(expensive.canUpgrade, false);
    assert.equal(expensive.upgradeCostMinor, 170_000);
  });

  it('defines immediate stadium economy effects separately from future sporting effects', () => {
    const stadium = getFacilityDefinition('STADIUM');
    const training = getFacilityDefinition('TRAINING_CENTER');

    assert.deepEqual(stadium.applyClubUpdate(3), {
      stadiumCapacity: 3_100,
      stadiumMaintenanceCostMinor: 30_000,
    });
    assert.deepEqual(training.applyClubUpdate(3), {});
  });
});
