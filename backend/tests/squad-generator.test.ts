import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { calculateTeamOverall } from '../src/modules/squad/team-overall.js';
import { generateInitialSquad } from '../src/modules/squad/squad-generator.js';

describe('generateInitialSquad', () => {
  it('creates a deterministic balanced playable squad', () => {
    const firstSquad = generateInitialSquad({
      clubId: 'club-human-1',
      clubKind: 'HUMAN',
      clubName: 'DZ United',
    });
    const secondSquad = generateInitialSquad({
      clubId: 'club-human-1',
      clubKind: 'HUMAN',
      clubName: 'DZ United',
    });

    assert.deepEqual(firstSquad, secondSquad);
    assert.equal(firstSquad.length, 25);
    assert.equal(firstSquad.filter((player) => player.position === 'GK').length, 3);
    assert.equal(firstSquad.filter((player) => player.position === 'CB').length, 4);
    assert.equal(firstSquad.filter((player) => player.position === 'CM').length, 4);
    assert.equal(firstSquad.filter((player) => player.position === 'ST').length, 2);
    assert.equal(firstSquad.every((player) => player.status === 'AVAILABLE'), true);
    assert.equal(firstSquad.every((player) => player.contract.salaryMinor > 0), true);
    assert.equal(firstSquad.every((player) => player.contract.valueMinor > 0), true);
  });

  it('keeps generated attributes inside football bounds', () => {
    const squad = generateInitialSquad({
      clubId: 'club-bot-1',
      clubKind: 'BOT',
      clubName: 'USM Casbah',
    });

    for (const player of squad) {
      assert.ok(player.age >= 17 && player.age <= 36);
      assert.ok(player.potential >= 45 && player.potential <= 90);
      assert.ok(player.morale >= 50 && player.morale <= 85);
      assert.ok(player.fatigue >= 5 && player.fatigue <= 25);
      for (const value of Object.values(player.attributes)) {
        assert.ok(value >= 20 && value <= 90);
      }
    }
  });

  it('keeps Wilaya starting squads modest with rare upside', () => {
    const squad = generateInitialSquad({
      clubId: 'club-human-wilaya',
      clubKind: 'HUMAN',
      clubName: 'JS Bejaia',
    });
    const teamOverall = calculateTeamOverall(
      squad.map((player, index) => ({
        ...player,
        id: `player-${index}`,
      })),
    );

    assert.ok(teamOverall >= 48);
    assert.ok(teamOverall <= 58);
    assert.ok(Math.max(...squad.map((player) => player.potential)) <= 80);
  });
});
