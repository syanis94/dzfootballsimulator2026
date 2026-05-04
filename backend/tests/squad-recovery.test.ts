import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  calculateSquadConditionRecoveryUpdates,
} from '../src/modules/squad/squad-recovery.js';

describe('squad condition recovery', () => {
  it('recovers fatigue and morale by 30 percent every 5 hours at infirmary level 1', () => {
    const updates = calculateSquadConditionRecoveryUpdates({
      infirmaryLevel: 1,
      now: new Date('2026-05-03T15:00:00.000Z'),
      players: [
        {
          conditionRecoveredAt: new Date('2026-05-03T05:00:00.000Z'),
          fatigue: 80,
          id: 'player-1',
          morale: 35,
        },
      ],
    });

    assert.deepEqual(updates, [
      {
        conditionRecoveredAt: new Date('2026-05-03T15:00:00.000Z'),
        fatigue: 20,
        id: 'player-1',
        morale: 95,
      },
    ]);
  });

  it('keeps partial recovery time when no full recovery cycle has passed', () => {
    const updates = calculateSquadConditionRecoveryUpdates({
      infirmaryLevel: 1,
      now: new Date('2026-05-03T09:59:00.000Z'),
      players: [
        {
          conditionRecoveredAt: new Date('2026-05-03T05:00:00.000Z'),
          fatigue: 80,
          id: 'player-1',
          morale: 35,
        },
      ],
    });

    assert.deepEqual(updates, []);
  });
});
