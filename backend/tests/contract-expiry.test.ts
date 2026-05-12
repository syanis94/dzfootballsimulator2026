import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildPlayerContractExpiryDate } from '../src/modules/squad/player-contract-expiry.js';

describe('buildPlayerContractExpiryDate', () => {
  it('diversifies contract end years deterministically instead of defaulting everyone to 2030', () => {
    const expiries = [
      buildPlayerContractExpiryDate('player-1', 19, 'HUMAN'),
      buildPlayerContractExpiryDate('player-2', 27, 'HUMAN'),
      buildPlayerContractExpiryDate('player-3', 34, 'BOT'),
      buildPlayerContractExpiryDate('player-4', 22, 'BOT'),
    ];

    assert.deepEqual(expiries.map((date) => date.toISOString().slice(5, 10)), ['06-30', '06-30', '06-30', '06-30']);
    assert.ok(new Set(expiries.map((date) => date.getUTCFullYear())).size > 1);
    assert.equal(expiries.every((date) => date.getUTCFullYear() >= 2026 && date.getUTCFullYear() <= 2029), true);
  });
});
