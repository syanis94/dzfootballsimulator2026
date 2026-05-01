import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import { createClubRepository } from '../src/modules/clubs/club.repository.js';

describe('createClubRepository', () => {
  it('rejects an unknown wilaya as a client error instead of an unexpected server error', async () => {
    const tx = {
      season: {
        async findFirst() {
          return {
            code: 'season-2026',
            id: 'season-1',
          };
        },
      },
      wilaya: {
        async findUnique() {
          return null;
        },
      },
    };
    const prisma = {
      async $transaction(callback: (client: typeof tx) => Promise<void>) {
        await callback(tx);
      },
    };
    const repository = createClubRepository(prisma as any);

    await assert.rejects(
      () =>
        repository.createForUser('user-1', {
          awayKitId: 'away-01',
          city: 'Akbou',
          crestId: 'crest-01',
          homeKitId: 'home-01',
          name: 'JS Akbou',
          stadiumName: 'Stade Akbou',
          ultrasName: 'Ultras Akbou',
          wilaya: 'Bejaia',
        }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.statusCode, 400);
        assert.equal(error.code, 'WILAYA_NOT_FOUND');
        return true;
      },
    );
  });
});
