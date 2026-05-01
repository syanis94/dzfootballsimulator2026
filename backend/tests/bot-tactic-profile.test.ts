import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildBotTacticProfile } from '../src/modules/tactics/bot-tactic-profile.js';
import type { TacticClubPlayer } from '../src/modules/tactics/tactics.types.js';

const players: TacticClubPlayer[] = [
  player('gk-1', 'GK'),
  player('lb-1', 'LB'),
  player('cb-1', 'CB'),
  player('cb-2', 'CB'),
  player('cb-3', 'CB'),
  player('rb-1', 'RB'),
  player('lwb-1', 'LWB'),
  player('rwb-1', 'RWB'),
  player('dm-1', 'DM'),
  player('dm-2', 'DM'),
  player('cm-1', 'CM'),
  player('cm-2', 'CM'),
  player('cm-3', 'CM'),
  player('am-1', 'AM'),
  player('lm-1', 'LM'),
  player('rm-1', 'RM'),
  player('lw-1', 'LW'),
  player('rw-1', 'RW'),
  player('st-1', 'ST'),
  player('st-2', 'ST'),
];

describe('buildBotTacticProfile', () => {
  it('creates deterministic but diverse bot tactical identities', () => {
    const profiles = [
      'bot-usm-akbou',
      'bot-cr-el-kseur',
      'bot-nr-bordj-mira',
      'bot-irc-tichy',
      'bot-wr-seddouk',
      'bot-js-oued-ghir',
    ].map((clubId) => buildBotTacticProfile({ clubId, players }));

    assert.equal(new Set(profiles.map((profile) => profile.formation)).size >= 4, true);
    assert.equal(new Set(profiles.map((profile) => collectiveSignature(profile))).size >= 4, true);

    for (const profile of profiles) {
      const assignedPlayerIds = profile.slots
        .map((slot) => slot.playerId)
        .filter((playerId): playerId is string => typeof playerId === 'string');

      assert.equal(profile.slots.length, 11);
      assert.equal(new Set(assignedPlayerIds).size, assignedPlayerIds.length);
      assert.equal(assignedPlayerIds.length, 11);
      assert.equal(profile.instructions.length >= 5, true);
      assert.equal(new Set(profile.instructions.map((instruction) => instruction.playerId)).size, profile.instructions.length);
    }

    assert.deepEqual(
      buildBotTacticProfile({ clubId: 'bot-usm-akbou', players }),
      buildBotTacticProfile({ clubId: 'bot-usm-akbou', players }),
    );
  });
});

function collectiveSignature(profile: ReturnType<typeof buildBotTacticProfile>) {
  return [
    profile.mentality,
    profile.pressing,
    profile.tempo,
    profile.width,
    profile.defensiveLine,
    profile.passingStyle,
  ].join(':');
}

function player(id: string, position: TacticClubPlayer['position']): TacticClubPlayer {
  return {
    displayName: id,
    id,
    position,
  };
}
