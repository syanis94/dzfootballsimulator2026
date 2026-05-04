import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createFacilitiesRepository } from '../src/modules/facilities/facilities.repository.js';

describe('createFacilitiesRepository', () => {
  it('creates missing boost balances with 10 owned boosts and a generation checkpoint', async () => {
    const inserts: unknown[][] = [];
    const prisma = {
      async $executeRaw(_strings: TemplateStringsArray, ...values: unknown[]) {
        inserts.push(values);
      },
    };
    const repository = createFacilitiesRepository(prisma as never);

    await repository.ensureDefaultBoostBalances('club-1');

    assert.equal(inserts.length, 4);
    for (const values of inserts) {
      assert.equal(values.includes(10), true);
      assert.equal(values.filter((value) => value instanceof Date).length, 3);
    }
  });
});
