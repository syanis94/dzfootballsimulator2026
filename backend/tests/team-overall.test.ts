import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  PLAYER_ATTRIBUTE_GROUPS,
  PLAYER_ATTRIBUTE_KEYS,
  mapPlayerAttributes,
} from '../src/modules/squad/player-attributes.js';
import { calculateTeamOverall } from '../src/modules/squad/team-overall.js';
import type { PlayerAttributes, SquadPlayerPosition } from '../src/modules/squad/squad.types.js';

const balancedAttributes: PlayerAttributes = {
  agility: 60,
  crossing: 60,
  decisions: 60,
  dribbling: 60,
  finishing: 60,
  handling: 60,
  heading: 60,
  leadership: 60,
  pace: 60,
  passing: 60,
  positioning: 60,
  reflexes: 60,
  setPieces: 60,
  stamina: 60,
  strength: 60,
  tackling: 60,
  technique: 60,
  vision: 60,
  workRate: 60,
};

describe('player attribute helpers', () => {
  it('tracks every numeric player attribute stored in the database', () => {
    assert.deepEqual(PLAYER_ATTRIBUTE_KEYS, [
      'agility',
      'crossing',
      'decisions',
      'dribbling',
      'finishing',
      'handling',
      'heading',
      'leadership',
      'pace',
      'passing',
      'positioning',
      'reflexes',
      'setPieces',
      'stamina',
      'strength',
      'tackling',
      'technique',
      'vision',
      'workRate',
    ]);
    assert.equal(PLAYER_ATTRIBUTE_GROUPS.flatMap((group) => group.keys).length, 19);
  });

  it('maps raw player fields into the shared attributes object', () => {
    const attributes = mapPlayerAttributes({
      ...balancedAttributes,
      id: 'player-1',
      displayName: 'Yacine Belkacem',
    });

    assert.equal(attributes.technique, 60);
    assert.equal(attributes.workRate, 60);
    assert.equal(Object.keys(attributes).length, 19);
  });
});

describe('calculateTeamOverall', () => {
  it('uses the best eleven players and rounds their calculated overalls', () => {
    const players = [
      ...Array.from({ length: 11 }, (_, index) => makePlayer(`starter-${index}`, 'CM', 64)),
      makePlayer('bench-1', 'CM', 30),
      makePlayer('bench-2', 'CM', 40),
    ];

    assert.equal(calculateTeamOverall(players), 64);
  });

  it('returns zero when no players are available', () => {
    assert.equal(calculateTeamOverall([]), 0);
  });
});

function makePlayer(id: string, position: SquadPlayerPosition, value: number) {
  return {
    id,
    position,
    attributes: Object.fromEntries(
      PLAYER_ATTRIBUTE_KEYS.map((key) => [key, value]),
    ) as PlayerAttributes,
  };
}
