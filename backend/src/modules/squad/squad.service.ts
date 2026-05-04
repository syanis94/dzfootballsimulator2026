import { AppError } from '../../http/app-error.js';
import { resolveVisiblePlayerOverall } from './player-overall.js';
import { calculateTeamOverall } from './team-overall.js';
import type {
  ClubPlayerRoles,
  MySquad,
  SquadPlayer,
  SquadPlayerRecord,
  SquadPlayerStatus,
  SquadRepository,
  UpdateClubPlayerRolesInput,
  UpdatePlayerProfileInput,
} from './squad.types.js';

const positionOrder = [
  'GK',
  'RB',
  'CB',
  'LB',
  'RWB',
  'LWB',
  'DM',
  'CM',
  'AM',
  'RM',
  'LM',
  'RW',
  'LW',
  'ST',
] as const;

export class SquadService {
  constructor(private readonly repository: SquadRepository) {}

  async ensureMySquad(userId: string): Promise<void> {
    await this.repository.ensureSquadsForManager(userId);
  }

  async getMySquad(userId: string, now = new Date()): Promise<MySquad> {
    await this.ensureMySquad(userId);
    await this.repository.applyConditionRecoveryForManager?.(userId, now);
    const players = await this.repository.findSquadByManager(userId);
    const squadPlayers = players.map(toSquadPlayer).sort(sortPlayers);

    return {
      players: squadPlayers,
      teamOverall: calculateTeamOverall(squadPlayers),
    };
  }

  async updatePlayerStatus(
    userId: string,
    playerId: string,
    status: SquadPlayerStatus,
  ): Promise<SquadPlayer> {
    const player = await this.repository.findPlayerOwnedByManager(userId, playerId);
    if (!player) {
      throw new AppError('Player was not found for this manager.', 404, 'PLAYER_NOT_FOUND');
    }

    return toSquadPlayer(await this.repository.updatePlayerStatus(player.id, status));
  }

  async updatePlayerProfile(
    userId: string,
    playerId: string,
    input: UpdatePlayerProfileInput,
  ): Promise<SquadPlayer> {
    const player = await this.repository.findPlayerOwnedByManager(userId, playerId);
    if (!player) {
      throw new AppError('Player was not found for this manager.', 404, 'PLAYER_NOT_FOUND');
    }

    const displayName = input.displayName.trim();
    if (displayName.length < 2 || displayName.length > 60) {
      throw new AppError('Player name is invalid.', 400, 'PLAYER_NAME_INVALID');
    }
    if (!Number.isInteger(input.jerseyNumber) || input.jerseyNumber < 1 || input.jerseyNumber > 99) {
      throw new AppError('Jersey number is invalid.', 400, 'JERSEY_NUMBER_INVALID');
    }

    return toSquadPlayer(
      await this.repository.updatePlayerProfile(player, {
        displayName,
        jerseyNumber: input.jerseyNumber,
      }),
    );
  }

  async getMyRoles(userId: string): Promise<ClubPlayerRoles> {
    await this.ensureMySquad(userId);
    const squad = await this.repository.findSquadByManager(userId);
    const clubId = resolveClubId(squad);
    return (await this.repository.findRolesByClubId(clubId)) ?? emptyRoles(clubId);
  }

  async updateMyRoles(userId: string, input: UpdateClubPlayerRolesInput): Promise<ClubPlayerRoles> {
    await this.ensureMySquad(userId);
    const squad = await this.repository.findSquadByManager(userId);
    const clubId = resolveClubId(squad);
    validateRoleOwnership(squad, input);

    return this.repository.upsertRoles(clubId, input);
  }
}

function toSquadPlayer(player: SquadPlayerRecord): SquadPlayer {
  return {
    ...player,
    overall: resolveVisiblePlayerOverall({
      attributes: player.attributes,
      overallCurrent: player.overallCurrent,
      position: player.position,
    }),
  };
}

function sortPlayers(left: SquadPlayer, right: SquadPlayer) {
  const leftPosition = positionOrder.indexOf(left.position);
  const rightPosition = positionOrder.indexOf(right.position);
  if (leftPosition !== rightPosition) {
    return leftPosition - rightPosition;
  }

  if (left.overall !== right.overall) {
    return right.overall - left.overall;
  }

  return left.displayName.localeCompare(right.displayName);
}

function resolveClubId(players: SquadPlayerRecord[]) {
  const clubId = players[0]?.clubId;
  if (!clubId) {
    throw new AppError('Club squad was not found.', 404, 'SQUAD_NOT_FOUND');
  }
  return clubId;
}

function validateRoleOwnership(players: SquadPlayerRecord[], input: UpdateClubPlayerRolesInput) {
  const validPlayerIds = new Set(players.map((player) => player.id));
  const selectedIds = [
    input.captainId,
    input.longFreeKickTakerId,
    input.shortFreeKickTakerId,
    input.leftCornerTakerId,
    input.rightCornerTakerId,
    input.penaltyTakerId,
  ].filter((id): id is string => typeof id === 'string' && id.length > 0);

  for (const playerId of selectedIds) {
    if (!validPlayerIds.has(playerId)) {
      throw new AppError('Role player does not belong to this club.', 403, 'ROLE_PLAYER_NOT_OWNED');
    }
  }
}

function emptyRoles(clubId: string): ClubPlayerRoles {
  return {
    captainId: null,
    clubId,
    leftCornerTakerId: null,
    longFreeKickTakerId: null,
    penaltyTakerId: null,
    rightCornerTakerId: null,
    shortFreeKickTakerId: null,
  };
}
