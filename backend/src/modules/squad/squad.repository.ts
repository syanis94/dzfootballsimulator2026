import type { Player, Prisma, PrismaClient } from '@prisma/client';

import { mapPlayerAttributes } from './player-attributes.js';
import { calculatePlayerOverall } from './player-overall.js';
import {
  assignBalancedSquadFromPool,
  type AssignablePoolPlayer,
  type AssignedSquadPlayer,
} from './squad-assignment.js';
import { generatePlayerPool } from './player-pool-generator.js';
import type {
  ClubPlayerRoles,
  SquadPlayerRecord,
  SquadPlayerStatus,
  SquadRepository,
  UpdateClubPlayerRolesInput,
} from './squad.types.js';

type TransactionClient = Prisma.TransactionClient;

const DEFAULT_FREE_PLAYER_POOL_SIZE = 10_000;

export function createSquadRepository(prisma: PrismaClient): SquadRepository {
  return {
    async ensureSquadsForManager(userId) {
      await prisma.$transaction(async (tx) => {
        const managerClub = await tx.club.findFirst({
          include: {
            division: {
              include: {
                clubs: true,
              },
            },
          },
          where: {
            kind: 'HUMAN',
            ownerId: userId,
          },
        });

        if (!managerClub) {
          return;
        }

        const clubs = managerClub.division?.clubs ?? [managerClub];
        for (const club of clubs) {
          await ensureSquadForClub(tx, {
            clubId: club.id,
            clubKind: club.kind,
            clubName: club.name,
          });
          await ensureJerseyNumbersForClub(tx, club.id);
        }
      });
    },
    async findPlayerOwnedByManager(userId, playerId) {
      const player = await prisma.player.findFirst({
        include: playerInclude,
        where: {
          id: playerId,
          club: {
            kind: 'HUMAN',
            ownerId: userId,
          },
        },
      });

      return player ? mapPlayer(player) : null;
    },
    async findSquadByManager(userId) {
      const players = await prisma.player.findMany({
        include: playerInclude,
        where: {
          club: {
            kind: 'HUMAN',
            ownerId: userId,
          },
        },
      });

      return players.map(mapPlayer);
    },
    async updatePlayerStatus(playerId, status) {
      const player = await prisma.player.update({
        data: {
          status,
        },
        include: playerInclude,
        where: {
          id: playerId,
        },
      });

      return mapPlayer(player);
    },
    async updatePlayerProfile(player, input) {
      const updated = await prisma.$transaction(async (tx) => {
        const otherPlayer =
          input.jerseyNumber === player.jerseyNumber
            ? null
            : await tx.player.findFirst({
                where: {
                  clubId: player.clubId,
                  id: {
                    not: player.id,
                  },
                  jerseyNumber: input.jerseyNumber,
                },
              });

        if (otherPlayer) {
          await tx.player.update({
            data: {
              jerseyNumber: null,
            },
            where: {
              id: player.id,
            },
          });
          await tx.player.update({
            data: {
              jerseyNumber: player.jerseyNumber,
            },
            where: {
              id: otherPlayer.id,
            },
          });
        }

        return tx.player.update({
          data: {
            displayName: input.displayName,
            jerseyNumber: input.jerseyNumber,
          },
          include: playerInclude,
          where: {
            id: player.id,
          },
        });
      });

      return mapPlayer(updated);
    },
    async findRolesByClubId(clubId) {
      const roles = await prisma.clubPlayerRoles.findUnique({
        where: {
          clubId,
        },
      });

      return roles ? mapRoles(roles) : null;
    },
    async upsertRoles(clubId, input) {
      const roles = await prisma.clubPlayerRoles.upsert({
        create: {
          clubId,
          ...normalizeRolesInput(input),
        },
        update: normalizeRolesInput(input),
        where: {
          clubId,
        },
      });

      return mapRoles(roles);
    },
  };
}

async function ensureSquadForClub(
  tx: TransactionClient,
  club: { clubId: string; clubKind: 'HUMAN' | 'BOT'; clubName: string },
) {
  const existingPlayerCount = await tx.player.count({
    where: {
      clubId: club.clubId,
    },
  });

  if (existingPlayerCount > 0) {
    await ensureJerseyNumbersForClub(tx, club.clubId);
    return;
  }

  await ensureFreePlayerPool(tx, DEFAULT_FREE_PLAYER_POOL_SIZE);
  const freePlayers = await tx.player.findMany({
    orderBy: {
      createdAt: 'asc',
    },
    where: {
      clubId: null,
    },
  });
  const squad = assignBalancedSquadFromPool({
    freePlayers: freePlayers.map(mapFreePlayer),
    seedKey: club.clubId,
  });

  for (const player of squad) {
    const contract = buildContractForAssignedPlayer(player);
    await tx.player.update({
      data: {
        clubId: club.clubId,
        jerseyNumber: player.jerseyNumber,
        contract: {
          upsert: {
            create: contract,
            update: contract,
          },
        },
      },
      where: {
        id: player.id,
      },
    });
  }
}

async function ensureFreePlayerPool(tx: TransactionClient, targetFreePlayers: number) {
  const freePlayerCount = await tx.player.count({
    where: {
      clubId: null,
    },
  });
  if (freePlayerCount >= targetFreePlayers) {
    return;
  }

  const players = generatePlayerPool({
    count: Math.max(targetFreePlayers - freePlayerCount, 0),
    seedKey: `north-africa-player-pool:${freePlayerCount}`,
  });

  await tx.player.createMany({
    data: players.map((player) => ({
      age: player.age,
      agility: player.attributes.agility,
      clubId: null,
      crossing: player.attributes.crossing,
      decisions: player.attributes.decisions,
      displayName: player.displayName,
      dribbling: player.attributes.dribbling,
      fatigue: player.fatigue,
      finishing: player.attributes.finishing,
      handling: player.attributes.handling,
      heading: player.attributes.heading,
      jerseyNumber: null,
      leadership: player.attributes.leadership,
      morale: player.morale,
      pace: player.attributes.pace,
      passing: player.attributes.passing,
      personality: player.personality,
      positioning: player.attributes.positioning,
      position: player.position,
      potential: player.potential,
      preferredFoot: player.preferredFoot,
      reflexes: player.attributes.reflexes,
      setPieces: player.attributes.setPieces,
      stamina: player.attributes.stamina,
      status: player.status,
      strength: player.attributes.strength,
      tackling: player.attributes.tackling,
      technique: player.attributes.technique,
      vision: player.attributes.vision,
      workRate: player.attributes.workRate,
    })),
  });
}

function mapFreePlayer(player: Player): AssignablePoolPlayer {
  return {
    age: player.age,
    attributes: mapPlayerAttributes(player),
    clubId: null,
    displayName: player.displayName,
    fatigue: player.fatigue,
    id: player.id,
    jerseyNumber: null,
    morale: player.morale,
    personality: player.personality,
    position: player.position,
    potential: player.potential,
    preferredFoot: player.preferredFoot,
    status: player.status,
  };
}

function buildContractForAssignedPlayer(player: AssignedSquadPlayer) {
  const overall = calculatePlayerOverall(player.position, player.attributes);
  const valueMinor = Math.round((overall * 1_250_000 + (36 - player.age) * 350_000) / 10) * 10;
  const salaryMinor = Math.round((overall * 13_500) / 100) * 100;

  return {
    expiresAt: new Date(Date.UTC(2030, 5, 30)),
    releaseClauseMinor: Math.round(valueMinor * 1.7),
    salaryMinor,
    valueMinor,
  };
}

async function ensureJerseyNumbersForClub(tx: TransactionClient, clubId: string) {
  const players = await tx.player.findMany({
    orderBy: {
      createdAt: 'asc',
    },
    select: {
      id: true,
      jerseyNumber: true,
    },
    where: {
      clubId,
    },
  });
  const usedNumbers = new Set(
    players
      .map((player) => player.jerseyNumber)
      .filter((number): number is number => typeof number === 'number'),
  );
  let nextNumber = 1;

  for (const player of players) {
    if (player.jerseyNumber) {
      continue;
    }

    while (usedNumbers.has(nextNumber)) {
      nextNumber += 1;
    }

    await tx.player.update({
      data: {
        jerseyNumber: nextNumber,
      },
      where: {
        id: player.id,
      },
    });
    usedNumbers.add(nextNumber);
  }
}

const playerInclude = {
  club: true,
  contract: true,
} satisfies Prisma.PlayerInclude;

type PlayerWithRelations = Prisma.PlayerGetPayload<{
  include: typeof playerInclude;
}>;

function mapPlayer(player: PlayerWithRelations): SquadPlayerRecord {
  if (!player.club) {
    throw new Error(`Player ${player.id} is not assigned to a club.`);
  }
  return {
    age: player.age,
    attributes: mapPlayerAttributes(player),
    clubId: player.clubId ?? player.club.id,
    clubName: player.club.name,
    contract: player.contract
      ? {
          expiresAt: player.contract.expiresAt,
          releaseClauseMinor: player.contract.releaseClauseMinor,
          salaryMinor: player.contract.salaryMinor,
          valueMinor: player.contract.valueMinor,
        }
      : null,
    displayName: player.displayName,
    fatigue: player.fatigue,
    id: player.id,
    jerseyNumber: player.jerseyNumber,
    morale: player.morale,
    personality: player.personality,
    position: player.position,
    potential: player.potential,
    preferredFoot: player.preferredFoot,
    status: player.status as SquadPlayerStatus,
  };
}

function normalizeRolesInput(input: UpdateClubPlayerRolesInput) {
  return {
    captainId: input.captainId ?? null,
    leftCornerTakerId: input.leftCornerTakerId ?? null,
    longFreeKickTakerId: input.longFreeKickTakerId ?? null,
    penaltyTakerId: input.penaltyTakerId ?? null,
    rightCornerTakerId: input.rightCornerTakerId ?? null,
    shortFreeKickTakerId: input.shortFreeKickTakerId ?? null,
  };
}

function mapRoles(roles: ClubPlayerRoles): ClubPlayerRoles {
  return {
    captainId: roles.captainId,
    clubId: roles.clubId,
    leftCornerTakerId: roles.leftCornerTakerId,
    longFreeKickTakerId: roles.longFreeKickTakerId,
    penaltyTakerId: roles.penaltyTakerId,
    rightCornerTakerId: roles.rightCornerTakerId,
    shortFreeKickTakerId: roles.shortFreeKickTakerId,
  };
}
