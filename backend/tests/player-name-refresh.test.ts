import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildPlayerNameRefreshUpdates } from '../prisma/refresh-player-names.js';

describe('buildPlayerNameRefreshUpdates', () => {
  it('renames existing players with unique diversified display names only', () => {
    const players = Array.from({ length: 10_000 }, (_, index) => ({
      id: `player-${index + 1}`,
    }));

    const updates = buildPlayerNameRefreshUpdates(players, {
      seedKey: 'refresh-name-diversity-test',
    });
    const displayNames = updates.map((update) => update.displayName);

    assert.equal(updates.length, players.length);
    assert.deepEqual(
      updates.map((update) => update.id),
      players.map((player) => player.id),
    );
    assert.equal(new Set(displayNames).size, displayNames.length);
    assert.equal(displayNames.every((name) => !/\s\d+$/.test(name)), true);
  });
});
