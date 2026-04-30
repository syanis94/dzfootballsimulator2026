import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import { TacticsService } from '../src/modules/tactics/tactics.service.js';
import { formationSlots } from '../src/modules/tactics/tactic-formations.js';
import type {
  SaveTacticInput,
  TacticClub,
  TacticsRepository,
} from '../src/modules/tactics/tactics.types.js';

const club: TacticClub = {
  id: 'club-1',
  name: 'Bejaia FC',
  teamOverall: 64,
  players: [
    { displayName: 'Y. Mebarki', id: 'player-gk', position: 'GK' },
    { displayName: 'A. Mahrez', id: 'player-rw', position: 'RW' },
    { displayName: 'R. Amoura', id: 'player-st', position: 'ST' },
  ],
};

function createInput(overrides: Partial<SaveTacticInput> = {}): SaveTacticInput {
  return {
    defensiveLine: 'MEDIUM',
    formation: 'FOUR_THREE_THREE',
    mentality: 'BALANCED',
    passingStyle: 'SHORT',
    pressing: 'HIGH',
    tempo: 'NORMAL',
    width: 'WIDE',
    instructions: [
      {
        marking: 'NORMAL',
        passes: 'BALANCED',
        playerId: 'player-rw',
        pressing: 'INTENSE',
        runs: 'YES',
        shooting: 'FREQUENT',
        support: 'ATTACK',
      },
    ],
    slots: [
      { playerId: 'player-gk', slotKey: 'GK' },
      { playerId: 'player-st', slotKey: 'ST' },
      { playerId: 'player-rw', slotKey: 'RW' },
    ],
    ...overrides,
  };
}

function createRepository(): TacticsRepository {
  return {
    async findClubForManager(userId) {
      assert.equal(userId, 'manager-1');
      return club;
    },
    async findTacticByClubId() {
      return null;
    },
    async saveTactic(_clubId, input) {
      return {
        club,
        id: 'tactic-1',
        ...input,
        slots: formationSlots[input.formation].map((slot) => {
          const playerId =
            input.slots.find((inputSlot) => inputSlot.slotKey === slot.slotKey)?.playerId ?? null;
          const player = club.players.find((item) => item.id === playerId) ?? null;

          return {
            ...slot,
            player,
            playerId,
          };
        }),
      };
    },
  };
}

describe('TacticsService', () => {
  it('saves and reloads a valid manager tactic', async () => {
    const service = new TacticsService(createRepository());

    const tactic = await service.saveMyTactic('manager-1', createInput());

    assert.equal(tactic.formation, 'FOUR_THREE_THREE');
    assert.equal(tactic.collective.pressing, 'HIGH');
    assert.equal(tactic.club.teamOverall, 64);
    assert.equal(tactic.slots.some((slot) => slot.player?.id === 'player-rw'), true);
    assert.equal(tactic.instructions[0]?.playerId, 'player-rw');
  });

  it('rejects a player owned by another club', async () => {
    const service = new TacticsService(createRepository());

    await assert.rejects(
      () =>
        service.saveMyTactic(
          'manager-1',
          createInput({
            slots: [{ playerId: 'other-player', slotKey: 'RW' }],
          }),
        ),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.statusCode, 403);
        assert.equal(error.code, 'TACTIC_PLAYER_NOT_OWNED');
        return true;
      },
    );
  });

  it('rejects a player placed twice', async () => {
    const service = new TacticsService(createRepository());

    await assert.rejects(
      () =>
        service.saveMyTactic(
          'manager-1',
          createInput({
            slots: [
              { playerId: 'player-rw', slotKey: 'RW' },
              { playerId: 'player-rw', slotKey: 'LW' },
            ],
          }),
        ),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.statusCode, 400);
        assert.equal(error.code, 'TACTIC_DUPLICATE_PLAYER');
        return true;
      },
    );
  });
});
