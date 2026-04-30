import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { prisma } from '../src/database/prisma.js';

describe('player pool schema', () => {
  const createdPlayerIds: string[] = [];

  after(async () => {
    if (createdPlayerIds.length > 0) {
      await prisma.player.deleteMany({
        where: {
          id: {
            in: createdPlayerIds,
          },
        },
      });
    }
    await prisma.$disconnect();
  });

  it('allows a player to exist as a free agent without a club', async () => {
    const player = await prisma.player.create({
      data: {
        age: 22,
        displayName: `Agent Libre Schema ${Date.now()}`,
        personality: 'PROFESSIONAL',
        position: 'CM',
        preferredFoot: 'RIGHT',
      },
    });
    createdPlayerIds.push(player.id);

    assert.equal(player.clubId, null);
  });
});
