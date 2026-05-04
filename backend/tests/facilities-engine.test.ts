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
  getBoostPendingCap,
  getConditionRecoveryIntervalHours,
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
    assert.equal(view.maxLevel, 20);
    assert.equal(view.canUpgrade, true);
    assert.equal(view.upgradeCostMinor, 180_000);
    assert.equal(view.effectLabel, '1 500 places · entretien 15 000 DZD');
    assert.equal(view.nextEffectLabel, '2 200 places · entretien 22 000 DZD');
  });

  it('allows upgrades until level 20 and marks insufficient budget', () => {
    const levelTen = calculateFacilityUpgrade({
      budgetMinor: 10_000_000,
      level: 10,
      type: 'TRAINING_CENTER',
    });
    const maxed = calculateFacilityUpgrade({
      budgetMinor: 500_000_000,
      level: 20,
      type: 'TRAINING_CENTER',
    });
    const expensive = calculateFacilityUpgrade({
      budgetMinor: 1_000,
      level: 2,
      type: 'ACADEMY',
    });

    assert.equal(levelTen.canUpgrade, true);
    assert.equal(levelTen.upgradeCostMinor, 5_110_000);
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

  it('starts player condition recovery at 30 percent every 5 hours and speeds it up with infirmary levels', () => {
    assert.equal(getConditionRecoveryIntervalHours(1), 5);
    assert.equal(getConditionRecoveryIntervalHours(20), 2);
    assert.equal(getFacilityDefinition('INFIRMARY').effectLabel(1), 'Récupération 30% / 5h · risque blessure -2%');
  });

  it('generates daily boosts from medical, training and academy levels', () => {
    const dailyAmounts = buildFacilityBoostDailyAmounts(new Map([
      ['ACADEMY', 4],
      ['INFIRMARY', 3],
      ['STADIUM', 6],
      ['TRAINING_CENTER', 20],
    ]));

    assert.deepEqual(dailyAmounts, {
      ATTRIBUTE: 12,
      CARE: 2,
      FATIGUE: 2,
      MORALE: 3,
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
        new Date('2026-05-01T21:00:00.000Z'),
        new Date('2026-05-03T08:00:00.000Z'),
      ),
      2,
    );
  });

  it('opens a new boost generation day at midnight in Algeria', () => {
    assert.equal(
      countElapsedGenerationDays(
        new Date('2026-05-03T22:30:00.000Z'),
        new Date('2026-05-03T23:05:00.000Z'),
      ),
      1,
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

  it('increases boost storage cap as facility level grows', () => {
    assert.equal(getBoostPendingCap(5), 10);
    assert.equal(getBoostPendingCap(12), 11);
    assert.equal(getBoostPendingCap(20), 12);
  });
});
