import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  FACILITY_TYPES,
  buildFacilityBoostDailyAmounts,
  buildFacilityView,
  calculateCappedBoostGeneration,
  calculateFacilityUpgrade,
  countElapsedGenerationDays,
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

  it('generates daily boosts from medical, training and academy levels', () => {
    const dailyAmounts = buildFacilityBoostDailyAmounts(new Map([
      ['ACADEMY', 4],
      ['INFIRMARY', 3],
      ['STADIUM', 6],
      ['TRAINING_CENTER', 5],
    ]));

    assert.deepEqual(dailyAmounts, {
      ATTRIBUTE: 5,
      CARE: 3,
      FATIGUE: 3,
      MORALE: 4,
    });
  });

  it('counts at most one boost generation per calendar day', () => {
    assert.equal(countElapsedGenerationDays(null, new Date('2026-05-03T10:00:00.000Z')), 1);
    assert.equal(
      countElapsedGenerationDays(
        new Date('2026-05-03T08:00:00.000Z'),
        new Date('2026-05-03T22:00:00.000Z'),
      ),
      0,
    );
    assert.equal(
      countElapsedGenerationDays(
        new Date('2026-05-01T23:00:00.000Z'),
        new Date('2026-05-03T08:00:00.000Z'),
      ),
      2,
    );
  });

  it('caps pending boosts at 10 until the manager claims them', () => {
    assert.deepEqual(
      calculateCappedBoostGeneration({
        dailyAmount: 4,
        elapsedDays: 3,
        pending: 8,
      }),
      {
        amount: 2,
        shouldMarkGenerated: true,
      },
    );
    assert.deepEqual(
      calculateCappedBoostGeneration({
        dailyAmount: 4,
        elapsedDays: 2,
        pending: 10,
      }),
      {
        amount: 0,
        shouldMarkGenerated: true,
      },
    );
  });
});
