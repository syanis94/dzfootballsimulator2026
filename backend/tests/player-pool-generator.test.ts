import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PLAYER_ATTRIBUTE_KEYS } from '../src/modules/squad/player-attributes.js';
import { generatePlayerPool } from '../src/modules/squad/player-pool-generator.js';

describe('generatePlayerPool', () => {
  it('creates deterministic free players with unique display names', () => {
    const first = generatePlayerPool({ count: 600, seedKey: 'north-africa-test' });
    const second = generatePlayerPool({ count: 600, seedKey: 'north-africa-test' });

    assert.deepEqual(first, second);
    assert.equal(first.length, 600);
    assert.equal(new Set(first.map((player) => player.displayName)).size, first.length);
    assert.equal(first.every((player) => player.clubId === null), true);
    assert.equal(first.every((player) => player.jerseyNumber === null), true);
  });

  it('can generate ten thousand visibly different player names', () => {
    const players = generatePlayerPool({ count: 10_000, seedKey: 'name-diversity-test' });
    const displayNames = players.map((player) => player.displayName);
    const firstNameCount = new Set(displayNames.map((name) => name.split(' ')[0])).size;
    const lastNameCount = new Set(displayNames.map((name) => name.split(' ').slice(1).join(' '))).size;

    assert.equal(new Set(displayNames).size, displayNames.length);
    assert.equal(displayNames.every((name) => !/\s\d+$/.test(name)), true);
    assert.ok(firstNameCount >= 80);
    assert.ok(lastNameCount >= 150);
  });

  it('mixes Algerian, Moroccan, and Tunisian name sets', () => {
    const players = generatePlayerPool({ count: 120, seedKey: 'origins-test' });
    const origins = new Set(players.map((player) => player.origin));

    assert.deepEqual(origins, new Set(['ALGERIA', 'MOROCCO', 'TUNISIA']));
  });

  it('fills every stored attribute in football bounds', () => {
    const players = generatePlayerPool({ count: 80, seedKey: 'attribute-test' });

    for (const player of players) {
      assert.ok(player.age >= 17 && player.age <= 36);
      assert.ok(player.potential >= 50 && player.potential <= 88);
      for (const key of PLAYER_ATTRIBUTE_KEYS) {
        assert.ok(player.attributes[key] >= 20 && player.attributes[key] <= 90);
      }
      assert.equal(Object.keys(player.attributes).length, 19);
    }
  });
});
