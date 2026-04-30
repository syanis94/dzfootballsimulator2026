import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PLAYER_ATTRIBUTE_KEYS } from '../src/modules/squad/player-attributes.js';
import {
  assignBalancedSquadFromPool,
  type AssignablePoolPlayer,
} from '../src/modules/squad/squad-assignment.js';
import { calculateTeamOverall } from '../src/modules/squad/team-overall.js';
import type { PlayerAttributes, SquadPlayerPosition } from '../src/modules/squad/squad.types.js';

describe('assignBalancedSquadFromPool', () => {
  it('selects 25 free players with fair position coverage and target team overall', () => {
    const pool = [
      ...players('GK', 4, 63),
      ...players('CB', 5, 63),
      ...players('RB', 3, 62),
      ...players('LB', 3, 62),
      ...players('CM', 5, 64),
      ...players('DM', 3, 62),
      ...players('AM', 3, 63),
      ...players('RW', 4, 64),
      ...players('LW', 3, 63),
      ...players('ST', 4, 62),
    ];

    const assigned = assignBalancedSquadFromPool({
      freePlayers: pool,
      seedKey: 'club-1',
      targetMax: 65,
      targetMin: 60,
    });

    assert.equal(assigned.length, 25);
    assert.equal(assigned.filter((player) => player.position === 'GK').length, 3);
    assert.equal(assigned.filter((player) => isDefender(player.position)).length, 8);
    assert.equal(assigned.filter((player) => isMidfielder(player.position)).length, 8);
    assert.equal(assigned.filter((player) => isAttacker(player.position)).length, 6);
    assert.equal(new Set(assigned.map((player) => player.jerseyNumber)).size, 25);
    assert.equal(assigned.every((player) => player.clubId === 'club-1'), true);
    assert.ok(calculateTeamOverall(assigned) >= 60);
    assert.ok(calculateTeamOverall(assigned) <= 65);
  });

  it('throws a clear error when the free pool cannot fill the squad', () => {
    assert.throws(
      () =>
        assignBalancedSquadFromPool({
          freePlayers: players('CM', 25, 63),
          seedKey: 'club-1',
        }),
      /POOL_EXHAUSTED/,
    );
  });
});

function players(
  position: SquadPlayerPosition,
  count: number,
  attributeValue: number,
): AssignablePoolPlayer[] {
  return Array.from({ length: count }, (_, index) => ({
    age: 22,
    attributes: Object.fromEntries(
      PLAYER_ATTRIBUTE_KEYS.map((key) => [key, attributeValue]),
    ) as PlayerAttributes,
    clubId: null,
    displayName: `${position} Player ${attributeValue} ${index}`,
    fatigue: 8,
    id: `${position}-${attributeValue}-${index}`,
    jerseyNumber: null,
    morale: 72,
    personality: 'PROFESSIONAL',
    position,
    potential: 72,
    preferredFoot: 'RIGHT',
    status: 'AVAILABLE',
  }));
}

function isDefender(position: SquadPlayerPosition) {
  return ['RB', 'CB', 'LB', 'RWB', 'LWB'].includes(position);
}

function isMidfielder(position: SquadPlayerPosition) {
  return ['DM', 'CM', 'AM', 'RM', 'LM'].includes(position);
}

function isAttacker(position: SquadPlayerPosition) {
  return ['RW', 'LW', 'ST'].includes(position);
}
