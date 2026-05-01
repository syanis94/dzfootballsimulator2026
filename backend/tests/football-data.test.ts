import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildFootballCoreSeed, resolveBotManagerName } from '../src/modules/football-data/seed-plan.js';
import {
  playerAttributesSchema,
  playerPositionSchema,
} from '../src/modules/football-data/player-validation.js';

describe('football-data seed plan', () => {
  it('builds deterministic Algeria football seed data', () => {
    const first = buildFootballCoreSeed('dz-core-v2');
    const second = buildFootballCoreSeed('dz-core-v2');

    assert.deepEqual(first, second);
    assert.equal(first.regions.length, 12);
    assert.equal(first.wilayas.length, 58);
    assert.equal(first.cities.length, 1541);
    assert.equal(first.leagueLevels.length, 6);
    assert.equal(first.divisions.length, 58);
    assert.equal(first.botClubs.length, 870);
    assert.equal(
      first.botClubs.every((botClub) => botClub.managerName.length > 0),
      true,
    );
    assert.equal(
      new Set(first.botClubs.map((botClub) => botClub.managerName)).size >= 100,
      true,
    );
    assert.equal(first.season.code, 'season-2026');
    assert.equal(first.divisions[0]?.code, 'lw-16-2026-g1');
    assert.equal(first.botClubs[0]?.slug, 'bot-16-1-usm-ain-benian');
    assert.ok(first.cities.some((city) => city.wilayaCode === '06' && city.name === 'Sidi-Aich'));
    assert.ok(first.cities.some((city) => city.wilayaCode === '58' && city.name === 'Hassi Fehal'));
  });

  it('assigns bot managers from Algeria, Tunisia, and Morocco in a stable rotation', () => {
    assert.equal(resolveBotManagerName(0), 'Mourad Bensalem');
    assert.equal(resolveBotManagerName(1), 'Kais Jebali');
    assert.equal(resolveBotManagerName(2), 'Youssef El Amrani');

    const plan = buildFootballCoreSeed('dz-core-v2');
    assert.deepEqual(
      plan.botClubs.slice(0, 6).map((botClub) => botClub.managerName),
      [
        'Mourad Bensalem',
        'Kais Jebali',
        'Youssef El Amrani',
        'Karim Ait Yahia',
        'Nabil Trabelsi',
        'Mehdi Benjelloun',
      ],
    );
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
