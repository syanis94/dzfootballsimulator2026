import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import { SquadService } from '../src/modules/squad/squad.service.js';
import type {
  ClubPlayerRoles,
  SquadPlayerRecord,
  SquadRepository,
} from '../src/modules/squad/squad.types.js';

function createPlayerRecord(overrides: Partial<SquadPlayerRecord> = {}): SquadPlayerRecord {
  return {
    age: 22,
    clubId: 'club-1',
    clubName: 'DZ United',
    contract: {
      expiresAt: new Date('2028-06-30T00:00:00.000Z'),
      releaseClauseMinor: 150000000,
      salaryMinor: 1200000,
      valueMinor: 80000000,
    },
    displayName: 'Karim Mansouri',
    fatigue: 12,
    id: 'player-1',
    jerseyNumber: 8,
    morale: 74,
    personality: 'PROFESSIONAL',
    position: 'CM',
    potential: 72,
    preferredFoot: 'RIGHT',
    status: 'AVAILABLE',
    attributes: {
      agility: 61,
      crossing: 55,
      decisions: 64,
      dribbling: 63,
      finishing: 57,
      handling: 25,
      heading: 52,
      leadership: 58,
      pace: 60,
      passing: 68,
      positioning: 55,
      reflexes: 22,
      setPieces: 56,
      stamina: 67,
      strength: 59,
      tackling: 61,
      technique: 66,
      vision: 65,
      workRate: 70,
    },
    ...overrides,
  };
}

describe('SquadService', () => {
  it('returns only the connected manager squad with calculated overall', async () => {
    let recoveredAt: Date | null = null;
    const repository: SquadRepository = {
      async ensureSquadsForManager() {},
      async applyConditionRecoveryForManager(userId, now) {
        assert.equal(userId, 'manager-1');
        recoveredAt = now;
      },
      async findPlayerOwnedByManager() {
        return null;
      },
      async findSquadByManager(userId) {
        assert.equal(userId, 'manager-1');
        return [createPlayerRecord()];
      },
      async updatePlayerStatus() {
        throw new Error('not used');
      },
      async updatePlayerProfile() {
        throw new Error('not used');
      },
      async findRolesByClubId() {
        return null;
      },
      async upsertRoles() {
        throw new Error('not used');
      },
    };
    const service = new SquadService(repository);

    const now = new Date('2026-05-03T15:00:00.000Z');
    const squad = await service.getMySquad('manager-1', now);

    assert.equal(recoveredAt, now);
    assert.equal(squad.players.length, 1);
    assert.equal(squad.players[0]?.overall, 64);
    assert.equal(squad.players[0]?.clubName, 'DZ United');
    assert.equal(squad.teamOverall, 64);
  });

  it('rejects status updates for a player owned by another manager', async () => {
    const repository: SquadRepository = {
      async ensureSquadsForManager() {},
      async findPlayerOwnedByManager() {
        return null;
      },
      async findSquadByManager() {
        return [];
      },
      async updatePlayerStatus() {
        throw new Error('not used');
      },
      async updatePlayerProfile() {
        throw new Error('not used');
      },
      async findRolesByClubId() {
        return null;
      },
      async upsertRoles() {
        throw new Error('not used');
      },
    };
    const service = new SquadService(repository);

    await assert.rejects(
      () => service.updatePlayerStatus('manager-1', 'other-player', 'RESERVE'),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.statusCode, 404);
        assert.equal(error.code, 'PLAYER_NOT_FOUND');
        return true;
      },
    );
  });

  it('updates a player profile only after ownership validation', async () => {
    const repository: SquadRepository = {
      async ensureSquadsForManager() {},
      async findPlayerOwnedByManager(_userId, playerId) {
        return createPlayerRecord({ id: playerId, jerseyNumber: 8 });
      },
      async findSquadByManager() {
        return [];
      },
      async updatePlayerStatus() {
        throw new Error('not used');
      },
      async updatePlayerProfile(player, input) {
        assert.equal(player.id, 'player-1');
        assert.equal(input.displayName, 'Riyad Mahrez');
        assert.equal(input.jerseyNumber, 10);
        return createPlayerRecord({
          displayName: 'Riyad Mahrez',
          id: player.id,
          jerseyNumber: 10,
        });
      },
      async findRolesByClubId() {
        return null;
      },
      async upsertRoles() {
        throw new Error('not used');
      },
    };
    const service = new SquadService(repository);

    const player = await service.updatePlayerProfile('manager-1', 'player-1', {
      displayName: 'Riyad Mahrez',
      jerseyNumber: 10,
    });

    assert.equal(player.displayName, 'Riyad Mahrez');
    assert.equal(player.jerseyNumber, 10);
  });

  it('rejects roles when a selected player does not belong to the manager club', async () => {
    const repository: SquadRepository = {
      async ensureSquadsForManager() {},
      async findPlayerOwnedByManager() {
        return null;
      },
      async findSquadByManager() {
        return [createPlayerRecord({ clubId: 'club-1', id: 'player-1' })];
      },
      async updatePlayerStatus() {
        throw new Error('not used');
      },
      async updatePlayerProfile() {
        throw new Error('not used');
      },
      async findRolesByClubId() {
        return null;
      },
      async upsertRoles() {
        throw new Error('not used');
      },
    };
    const service = new SquadService(repository);

    await assert.rejects(
      () =>
        service.updateMyRoles('manager-1', {
          captainId: 'player-1',
          leftCornerTakerId: 'external-player',
        }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.statusCode, 403);
        assert.equal(error.code, 'ROLE_PLAYER_NOT_OWNED');
        return true;
      },
    );
  });

  it('saves player roles for the manager club', async () => {
    const savedRoles: ClubPlayerRoles = {
      captainId: 'player-1',
      clubId: 'club-1',
      leftCornerTakerId: 'player-1',
      longFreeKickTakerId: null,
      penaltyTakerId: null,
      rightCornerTakerId: null,
      shortFreeKickTakerId: null,
    };
    const repository: SquadRepository = {
      async ensureSquadsForManager() {},
      async findPlayerOwnedByManager() {
        return null;
      },
      async findSquadByManager() {
        return [createPlayerRecord({ clubId: 'club-1', id: 'player-1' })];
      },
      async updatePlayerStatus() {
        throw new Error('not used');
      },
      async updatePlayerProfile() {
        throw new Error('not used');
      },
      async findRolesByClubId() {
        return null;
      },
      async upsertRoles(clubId, roles) {
        assert.equal(clubId, 'club-1');
        assert.equal(roles.captainId, 'player-1');
        return savedRoles;
      },
    };
    const service = new SquadService(repository);

    const roles = await service.updateMyRoles('manager-1', {
      captainId: 'player-1',
      leftCornerTakerId: 'player-1',
    });

    assert.deepEqual(roles, savedRoles);
  });
});
