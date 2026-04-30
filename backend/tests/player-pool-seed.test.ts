import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildPlayerPoolSeedData, parsePlayerPoolSeedArgs } from '../prisma/seed-player-pool.js';

describe('parsePlayerPoolSeedArgs', () => {
  it('defaults to seeding 10000 free players without reset', () => {
    assert.deepEqual(parsePlayerPoolSeedArgs([]), {
      count: 10_000,
      reset: false,
    });
  });

  it('accepts a positional count because npm run strips unknown flags', () => {
    assert.deepEqual(parsePlayerPoolSeedArgs(['300']), {
      count: 300,
      reset: false,
    });
  });

  it('requires an explicit confirmation flag for destructive reset', () => {
    assert.throws(() => parsePlayerPoolSeedArgs(['--reset']), /confirm-reset-player-pool/);
    assert.deepEqual(parsePlayerPoolSeedArgs(['--reset', '--confirm-reset-player-pool', '--count', '300']), {
      count: 300,
      reset: true,
    });
  });
});

describe('buildPlayerPoolSeedData', () => {
  it('maps generated free players to prisma createMany records', () => {
    const players = buildPlayerPoolSeedData({
      count: 75,
      seedKey: 'seed-test',
    });

    assert.equal(players.length, 75);
    assert.equal(new Set(players.map((player) => player.displayName)).size, 75);
    assert.equal(players.every((player) => player.clubId === null), true);
    assert.equal(players.every((player) => player.jerseyNumber === null), true);
    assert.equal(players.every((player) => typeof player.technique === 'number'), true);
    assert.equal(players.every((player) => typeof player.handling === 'number'), true);
  });

  it('keeps new display names unique against names already in the database', () => {
    const firstBatch = buildPlayerPoolSeedData({
      count: 10,
      seedKey: 'same-seed',
    });
    const secondBatch = buildPlayerPoolSeedData({
      count: 10,
      existingDisplayNames: firstBatch.map((player) => player.displayName),
      seedKey: 'same-seed',
    });

    const allNames = [
      ...firstBatch.map((player) => player.displayName),
      ...secondBatch.map((player) => player.displayName),
    ];
    assert.equal(new Set(allNames).size, allNames.length);
    assert.equal(allNames.every((name) => !/\s\d+$/.test(name)), true);
  });
});
