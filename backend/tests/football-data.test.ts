import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildFootballCoreSeed } from '../src/modules/football-data/seed-plan.js';
import {
  playerAttributesSchema,
  playerPositionSchema,
} from '../src/modules/football-data/player-validation.js';

describe('football-data seed plan', () => {
  it('builds deterministic Algeria football seed data', () => {
    const first = buildFootballCoreSeed('dz-core-v1');
    const second = buildFootballCoreSeed('dz-core-v1');

    assert.deepEqual(first, second);
    assert.equal(first.wilayas.length >= 10, true);
    assert.equal(first.botClubs.length >= 20, true);
    assert.equal(first.season.code, 'season-2026');
    assert.equal(first.division.code, 'dz-d1-2026');
    assert.equal(first.botClubs[0]?.slug, 'bot-usm-casbah');
  });

  it('validates supported player positions and bounded attributes', () => {
    assert.equal(playerPositionSchema.parse('GK'), 'GK');
    assert.equal(playerPositionSchema.safeParse('COACH').success, false);

    const result = playerAttributesSchema.safeParse({
      finishing: 72,
      pace: 68,
      passing: 74,
      stamina: 81,
      tackling: 53,
      technique: 77,
    });

    assert.equal(result.success, true);
    assert.equal(playerAttributesSchema.safeParse({ finishing: 101 }).success, false);
  });
});
