import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { selectBotSquadRefreshActions } from '../src/modules/squad/bot-squad-ai.js';

describe('selectBotSquadRefreshActions', () => {
  it('renews expiring useful bot players and replaces weak aging players with better free agents', () => {
    const actions = selectBotSquadRefreshActions({
      freePlayers: [
        { id: 'free-good', age: 23, overall: 56, position: 'CM', potential: 66 },
        { id: 'free-weak', age: 32, overall: 42, position: 'ST', potential: 45 },
      ],
      now: new Date('2026-05-07T12:00:00.000Z'),
      squad: [
        { contractExpiresAt: new Date('2026-06-30T00:00:00.000Z'), id: 'keeper', age: 24, overall: 55, position: 'GK', potential: 62 },
        { contractExpiresAt: new Date('2028-06-30T00:00:00.000Z'), id: 'old-weak', age: 34, overall: 43, position: 'CM', potential: 44 },
        { contractExpiresAt: new Date('2028-06-30T00:00:00.000Z'), id: 'prime', age: 25, overall: 54, position: 'ST', potential: 59 },
      ],
    });

    assert.deepEqual(actions.renewPlayerIds, ['keeper']);
    assert.deepEqual(actions.releasePlayerIds, ['old-weak']);
    assert.deepEqual(actions.signFreePlayerIds, ['free-good']);
  });
});
