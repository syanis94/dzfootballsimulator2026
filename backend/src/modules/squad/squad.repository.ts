import type { Player, Prisma, PrismaClient } from '@prisma/client';

import { mapPlayerAttributes } from './player-attributes.js';
import { calculatePlayerOverall, resolveVisiblePlayerOverall } from './player-overall.js';
import { normalizePlayerRatings } from './player-rating-balance.js';
import {
  calculatePlayerValueMinor,
  normalizePlayerReleaseClauseMinor,
  normalizePlayerValueMinor,
} from './player-valuation.js';
import { bootstrapClubFinance } from '../gameplay/finance-bootstrap-service.js';
import { calculateMonthlySalary } from '../gameplay/salary-service.js';
import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';
import { getAgePeakBand } from '../gameplay/player-development-service.js';
import {
  assignBalancedSquadFromPool,
  SQUAD_POSITION_PLAN,
  type AssignablePoolPlayer,
  type AssignedSquadPlayer,
} from './squad-assignment.js';
import { generatePlayerPool } from './player-pool-generator.js';
import { buildPlayerContractExpiryDate } from './player-contract-expiry.js';
import { calculateSquadConditionRecoveryUpdates } from './squad-recovery.js';
import { selectBotSquadRefreshActions } from './bot-squad-ai.js';
import { buildBotTacticProfile } from '../tactics/bot-tactic-profile.js';
import { formationSlots } from '../tactics/tactic-formations.js';
import type { TacticClubPlayer } from '../tactics/tactics.types.js';
import type {
  ClubPlayerRoles,
  SquadPlayerRecord,
  SquadPlayerPosition,
  SquadPlayerStatus,
  SquadRepository,
  UpdateClubPlayerRolesInput,
} from './squad.types.js';

type TransactionClient = Prisma.TransactionClient;

const SQUAD_BOOTSTRAP_TRANSACTION_TIMEOUT_MS = 20_000;
const SQUAD_ASSIGNMENT_FREE_PLAYER_TARGET = SQUAD_POSITION_PLAN.length * 2;
const REQUIRED_FREE_PLAYERS_BY_POSITION = SQUAD_POSITION_PLAN.reduce(
  (counts, position) => ({
    ...counts,
    [position]: (counts[position] ?? 0) + 1,
  }),
  {} as Record<SquadPlayerPosition, number>,
);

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
        const divisionLevel = (managerClub.division?.level ?? 'WILAYA') as DivisionLevelCode;
        for (const club of clubs) {
          await ensureSquadForClub(tx, {
            clubId: club.id,
            clubKind: club.kind,
            clubName: club.name,
            divisionLevel,
          });
          await ensureJerseyNumbersForClub(tx, club.id);
        }
      }, {
        timeout: SQUAD_BOOTSTRAP_TRANSACTION_TIMEOUT_MS,
      });
    },
    async applyConditionRecoveryForManager(userId, now) {
      const club = await prisma.club.findFirst({
        select: {
          id: true,
          facilities: {
            select: {
              level: true,
              type: true,
            },
          },
        },
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      if (!club) {
        return;
      }

      const infirmaryLevel = club.facilities.find((facility) => facility.type === 'INFIRMARY')?.level ?? 1;
      const players = await prisma.$queryRaw<Array<{
        conditionRecoveredAt: Date | null;
        fatigue: number;
        id: string;
        morale: number;
      }>>`
        SELECT "conditionRecoveredAt", "fatigue", "id", "morale"
        FROM "Player"
        WHERE "clubId" = ${club.id}
      `;
      const updates = calculateSquadConditionRecoveryUpdates({
        infirmaryLevel,
        now,
        players,
      });

      if (updates.length === 0) {
        return;
      }

      await prisma.$transaction(
        updates.map((update) =>
          prisma.$executeRaw`
            UPDATE "Player"
            SET "conditionRecoveredAt" = ${update.conditionRecoveredAt},
                "fatigue" = ${update.fatigue},
                "morale" = ${update.morale},
                "updatedAt" = ${now}
            WHERE "id" = ${update.id}
          `,
        ),
      );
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
    async updatePlayerTransferListing(player, input) {
      const updated = await prisma.player.update({
        data: {
          askingPriceMinor: input.askingPriceMinor,
          isTransferListed: true,
          transferListedAt: input.listedAt,
        },
        include: playerInclude,
        where: {
          id: player.id,
        },
      });

      return mapPlayer(updated);
    },
    async releasePlayerFromClub(player) {
      await prisma.$transaction(async (tx) => {
        await tx.tacticSlot.updateMany({
          data: {
            playerId: null,
          },
          where: {
            playerId: player.id,
          },
        });
        await tx.tacticPlayerInstruction.deleteMany({
          where: {
            playerId: player.id,
          },
        });
        await tx.clubPlayerRoles.updateMany({
          data: {
            captainId: null,
          },
          where: {
            captainId: player.id,
          },
        });
        await tx.clubPlayerRoles.updateMany({
          data: {
            leftCornerTakerId: null,
          },
          where: {
            leftCornerTakerId: player.id,
          },
        });
        await tx.clubPlayerRoles.updateMany({
          data: {
            longFreeKickTakerId: null,
          },
          where: {
            longFreeKickTakerId: player.id,
          },
        });
        await tx.clubPlayerRoles.updateMany({
          data: {
            penaltyTakerId: null,
          },
          where: {
            penaltyTakerId: player.id,
          },
        });
        await tx.clubPlayerRoles.updateMany({
          data: {
            rightCornerTakerId: null,
          },
          where: {
            rightCornerTakerId: player.id,
          },
        });
        await tx.clubPlayerRoles.updateMany({
          data: {
            shortFreeKickTakerId: null,
          },
          where: {
            shortFreeKickTakerId: player.id,
          },
        });
        await tx.playerContract.deleteMany({
          where: {
            playerId: player.id,
          },
        });
        await tx.player.update({
          data: {
            askingPriceMinor: null,
            clubId: null,
            isTransferListed: false,
            jerseyNumber: null,
            transferListedAt: null,
          },
          where: {
            id: player.id,
          },
        });
      });

      return { playerId: player.id };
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
  club: { clubId: string; clubKind: 'HUMAN' | 'BOT'; clubName: string; divisionLevel: DivisionLevelCode },
) {
  const existingPlayerCount = await tx.player.count({
    where: {
      clubId: club.clubId,
    },
  });

  if (existingPlayerCount > 0) {
    await normalizeExistingContractsForClub(tx, club);
    if (club.clubKind === 'BOT') {
      await ensureBotSquadRefresh(tx, {
        clubId: club.clubId,
        clubKind: 'BOT',
        divisionLevel: club.divisionLevel,
      });
    }
    await ensureJerseyNumbersForClub(tx, club.clubId);
    if (club.clubKind === 'BOT') {
      await ensureBotTacticForClub(tx, club.clubId);
    }
    return;
  }

  await ensureFreePlayerPool(tx, SQUAD_ASSIGNMENT_FREE_PLAYER_TARGET);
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

  let monthlySalaryBill = 0;
  for (const player of squad) {
    const rawOverall = calculatePlayerOverall(player.position, player.attributes);
    const ratings = normalizePlayerRatings({
      divisionLevel: club.divisionLevel,
      overallBase: rawOverall,
      overallCurrent: rawOverall,
      potential: player.potential,
    });
    const contract = buildContractForAssignedPlayer({
      ...player,
      potential: ratings.potential,
    }, club.divisionLevel, club.clubKind);
    await tx.player.update({
      data: {
        agePeakBand: getAgePeakBand(player.age),
        clubId: club.clubId,
        form: 50,
        jerseyNumber: player.jerseyNumber,
        overallBase: ratings.overallBase ?? ratings.overallCurrent,
        overallCurrent: ratings.overallCurrent,
        potential: ratings.potential,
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
    monthlySalaryBill += contract.salaryMinor;
  }

  await bootstrapAssignedClubFinance(tx, club.clubId, club.divisionLevel, monthlySalaryBill);

  if (club.clubKind === 'BOT') {
    await ensureBotTacticForClub(tx, club.clubId);
  }
}

async function ensureBotSquadRefresh(
  tx: TransactionClient,
  club: { clubId: string; clubKind: 'BOT'; divisionLevel: DivisionLevelCode },
) {
  const [squad, freePlayers] = await Promise.all([
    tx.player.findMany({
      include: {
        contract: true,
      },
      where: {
        clubId: club.clubId,
      },
    }),
    tx.player.findMany({
      orderBy: [
        { overallCurrent: 'desc' },
        { potential: 'desc' },
        { age: 'asc' },
      ],
      take: 12,
      where: {
        clubId: null,
        age: {
          lte: 30,
        },
      },
    }),
  ]);
  const actions = selectBotSquadRefreshActions({
    freePlayers: freePlayers.map((player) => ({
      age: player.age,
      id: player.id,
      overall: player.overallCurrent,
      position: player.position,
      potential: player.potential,
    })),
    now: new Date(),
    squad: squad.map((player) => ({
      age: player.age,
      contractExpiresAt: player.contract?.expiresAt ?? null,
      id: player.id,
      overall: player.overallCurrent,
      position: player.position,
      potential: player.potential,
    })),
  });

  if (actions.renewPlayerIds.length) {
    for (const player of squad.filter((item) => actions.renewPlayerIds.includes(item.id))) {
      await tx.playerContract.updateMany({
        data: {
          expiresAt: buildPlayerContractExpiryDate(player.id, player.age, 'BOT', new Date().getUTCFullYear()),
        },
        where: {
          playerId: player.id,
        },
      });
    }
  }

  if (actions.releasePlayerIds.length) {
    await tx.playerContract.deleteMany({
      where: {
        playerId: {
          in: actions.releasePlayerIds,
        },
      },
    });
    await tx.player.updateMany({
      data: {
        askingPriceMinor: null,
        clubId: null,
        isTransferListed: false,
        jerseyNumber: null,
        transferListedAt: null,
      },
      where: {
        id: {
          in: actions.releasePlayerIds,
        },
      },
    });
  }

  for (const freePlayer of freePlayers.filter((player) => actions.signFreePlayerIds.includes(player.id))) {
    const assigned = {
      ...mapFreePlayer(freePlayer),
      clubId: club.clubId,
      jerseyNumber: 99,
    };
    const contract = buildContractForAssignedPlayer(assigned, club.divisionLevel, 'BOT');
    await tx.player.update({
      data: {
        clubId: club.clubId,
        contract: {
          upsert: {
            create: contract,
            update: contract,
          },
        },
      },
      where: {
        id: freePlayer.id,
      },
    });
  }
}

async function bootstrapAssignedClubFinance(
  tx: TransactionClient,
  clubId: string,
  divisionLevel: DivisionLevelCode,
  monthlySalaryBill: number,
) {
  const club = await tx.club.findUnique({
    select: {
      algeriaCupTicketPriceMinor: true,
      budgetMinor: true,
      championshipTicketPriceMinor: true,
      lastSalarySettlementSeasonId: true,
      matchDrawBonusMinor: true,
      matchWinBonusMinor: true,
      monthlyRevenueBase: true,
      payrollPressureCycles: true,
      sponsorMonthlyIncomeMinor: true,
      sponsorTier: true,
      stadiumAvgAttendanceRate: true,
      stadiumCapacity: true,
      stadiumConcessionRate: true,
      stadiumMaintenanceCostMinor: true,
      stadiumName: true,
      stadiumTicketPriceMinor: true,
      transferPressure: true,
      wilayaCupTicketPriceMinor: true,
    },
    where: {
      id: clubId,
    },
  });
  if (!club) {
    return;
  }

  const bootstrapped = bootstrapClubFinance({
    budgetMinor: club.budgetMinor,
    divisionLevel,
    monthlySalaryBill,
    players: [],
    stadiumName: club.stadiumName,
  });

  await tx.club.update({
    data: {
      budgetMinor: bootstrapped.budgetMinor,
      algeriaCupTicketPriceMinor: club.algeriaCupTicketPriceMinor > 0
        ? club.algeriaCupTicketPriceMinor
        : bootstrapped.algeriaCupTicketPriceMinor,
      championshipTicketPriceMinor: club.championshipTicketPriceMinor > 0
        ? club.championshipTicketPriceMinor
        : bootstrapped.championshipTicketPriceMinor,
      lastSalarySettlementSeasonId: club.lastSalarySettlementSeasonId,
      matchDrawBonusMinor: club.matchDrawBonusMinor > 0
        ? club.matchDrawBonusMinor
        : bootstrapped.matchDrawBonusMinor,
      matchWinBonusMinor: club.matchWinBonusMinor > 0
        ? club.matchWinBonusMinor
        : bootstrapped.matchWinBonusMinor,
      monthlyRevenueBase: club.monthlyRevenueBase > 0
        ? club.monthlyRevenueBase
        : bootstrapped.monthlyRevenueBase,
      monthlySalaryBill,
      payrollPressureCycles: club.payrollPressureCycles,
      sponsorMonthlyIncomeMinor: club.sponsorMonthlyIncomeMinor > 0
        ? club.sponsorMonthlyIncomeMinor
        : bootstrapped.sponsorMonthlyIncomeMinor,
      sponsorTier: club.sponsorMonthlyIncomeMinor > 0 ? club.sponsorTier : bootstrapped.sponsorTier,
      stadiumAvgAttendanceRate: club.stadiumAvgAttendanceRate > 0
        ? club.stadiumAvgAttendanceRate
        : bootstrapped.stadiumAvgAttendanceRate,
      stadiumCapacity: club.stadiumCapacity > 0 ? club.stadiumCapacity : bootstrapped.stadiumCapacity,
      stadiumConcessionRate: club.stadiumConcessionRate > 0
        ? club.stadiumConcessionRate
        : bootstrapped.stadiumConcessionRate,
      stadiumMaintenanceCostMinor: club.stadiumMaintenanceCostMinor > 0
        ? club.stadiumMaintenanceCostMinor
        : bootstrapped.stadiumMaintenanceCostMinor,
      stadiumTicketPriceMinor: club.stadiumTicketPriceMinor > 0
        ? club.stadiumTicketPriceMinor
        : bootstrapped.stadiumTicketPriceMinor,
      transferPressure: club.transferPressure,
      wilayaCupTicketPriceMinor: club.wilayaCupTicketPriceMinor > 0
        ? club.wilayaCupTicketPriceMinor
        : bootstrapped.wilayaCupTicketPriceMinor,
    },
    where: {
      id: clubId,
    },
  });
}

async function ensureBotTacticForClub(tx: TransactionClient, clubId: string) {
  const players = await tx.player.findMany({
    orderBy: {
      createdAt: 'asc',
    },
    select: {
      displayName: true,
      id: true,
      position: true,
    },
    where: {
      clubId,
    },
  });

  if (players.length === 0) {
    return;
  }

  const profile = buildBotTacticProfile({
    clubId,
    players: players.map((player) => ({
      displayName: player.displayName,
      id: player.id,
      position: player.position,
    })) satisfies TacticClubPlayer[],
  });
  const tactic = await tx.tactic.upsert({
    create: {
      clubId,
      defensiveLine: profile.defensiveLine,
      formation: profile.formation,
      mentality: profile.mentality,
      passingStyle: profile.passingStyle,
      pressing: profile.pressing,
      tempo: profile.tempo,
      width: profile.width,
    },
    update: {
      defensiveLine: profile.defensiveLine,
      formation: profile.formation,
      mentality: profile.mentality,
      passingStyle: profile.passingStyle,
      pressing: profile.pressing,
      tempo: profile.tempo,
      width: profile.width,
    },
    where: {
      clubId,
    },
  });

  await tx.tacticSlot.deleteMany({
    where: {
      tacticId: tactic.id,
    },
  });
  await tx.tacticSlot.createMany({
    data: buildBotSlots(profile).map((slot) => ({
      playerId: slot.playerId,
      position: slot.position,
      slotKey: slot.slotKey,
      sortOrder: slot.sortOrder,
      tacticId: tactic.id,
      x: slot.x,
      y: slot.y,
    })),
  });

  await tx.tacticPlayerInstruction.deleteMany({
    where: {
      tacticId: tactic.id,
    },
  });
  if (profile.instructions.length > 0) {
    await tx.tacticPlayerInstruction.createMany({
      data: profile.instructions.map((instruction) => ({
        marking: instruction.marking,
        passes: instruction.passes,
        playerId: instruction.playerId,
        pressing: instruction.pressing,
        runs: instruction.runs,
        shooting: instruction.shooting,
        support: instruction.support,
        tacticId: tactic.id,
      })),
    });
  }
}

function buildBotSlots(profile: ReturnType<typeof buildBotTacticProfile>) {
  const playerBySlotKey = new Map(profile.slots.map((slot) => [slot.slotKey, slot.playerId ?? null]));

  return formationSlots[profile.formation].map((slot) => ({
    ...slot,
    playerId: playerBySlotKey.get(slot.slotKey) ?? null,
  }));
}

async function ensureFreePlayerPool(tx: TransactionClient, targetFreePlayers: number) {
  const freePlayersByPosition = await tx.player.groupBy({
    by: ['position'],
    _count: {
      _all: true,
    },
    where: {
      clubId: null,
    },
  });
  const freePlayerCount = freePlayersByPosition.reduce(
    (total, positionGroup) => total + positionGroup._count._all,
    0,
  );
  const currentCounts = new Map(
    freePlayersByPosition.map((positionGroup) => [positionGroup.position, positionGroup._count._all]),
  );
  const hasEnoughPlayersForOneSquad = Object.entries(REQUIRED_FREE_PLAYERS_BY_POSITION).every(
    ([position, requiredCount]) =>
      (currentCounts.get(position as SquadPlayerPosition) ?? 0) >= requiredCount,
  );

  if (hasEnoughPlayersForOneSquad) {
    return;
  }

  const players = generatePlayerPool({
    count: targetFreePlayers,
    seedKey: `north-africa-player-pool:${freePlayerCount}`,
  });

  await tx.player.createMany({
    data: players.map((player) => ({
      age: player.age,
      agility: player.attributes.agility,
      agePeakBand: getAgePeakBand(player.age),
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
      overallBase: Math.min(
        player.potential,
        calculatePlayerOverall(player.position, player.attributes),
      ),
      overallCurrent: Math.min(
        player.potential,
        calculatePlayerOverall(player.position, player.attributes),
      ),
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

function buildContractForAssignedPlayer(
  player: AssignedSquadPlayer,
  divisionLevel: DivisionLevelCode,
  clubKind: 'BOT' | 'HUMAN',
) {
  const rawOverall = calculatePlayerOverall(player.position, player.attributes);
  const ratings = normalizePlayerRatings({
    divisionLevel,
    overallBase: rawOverall,
    overallCurrent: rawOverall,
    potential: player.potential,
  });
  const visibleOverall = ratings.overallCurrent;
  const valueMinor = calculatePlayerValueMinor({
    age: player.age,
    divisionLevel,
    overallCurrent: visibleOverall,
    potential: ratings.potential,
  });
  const salaryMinor = calculateMonthlySalary({
    age: player.age,
    divisionLevel,
    form: 50,
    overallCurrent: visibleOverall,
    potential: ratings.potential,
  });

  return {
    expiresAt: buildPlayerContractExpiryDate(player.id, player.age, clubKind),
    releaseClauseMinor: Math.round(valueMinor * 1.7),
    salaryMinor,
    valueMinor,
  };
}

async function normalizeExistingContractsForClub(
  tx: TransactionClient,
  club: { clubId: string; clubKind: 'BOT' | 'HUMAN'; divisionLevel: DivisionLevelCode },
) {
  const players = await tx.player.findMany({
    include: {
      contract: true,
    },
    where: {
      clubId: club.clubId,
    },
  });

  for (const player of players) {
    const rawOverall = player.overallCurrent || calculatePlayerOverall(player.position, mapPlayerAttributes(player));
    const ratings = normalizePlayerRatings({
      divisionLevel: club.divisionLevel,
      overallBase: player.overallBase,
      overallCurrent: rawOverall,
      potential: player.potential,
    });
    const valueMinor = normalizePlayerValueMinor({
      age: player.age,
      currentValueMinor: player.contract?.valueMinor,
      divisionLevel: club.divisionLevel,
      overallCurrent: ratings.overallCurrent,
      potential: ratings.potential,
    });
    const releaseClauseMinor = normalizePlayerReleaseClauseMinor({
      currentReleaseClauseMinor: player.contract?.releaseClauseMinor,
      valueMinor,
    });
    const salaryMinor = player.contract?.salaryMinor ?? calculateMonthlySalary({
      age: player.age,
      divisionLevel: club.divisionLevel,
      form: player.form,
      overallCurrent: ratings.overallCurrent,
      potential: ratings.potential,
    });

    if (
      player.overallBase !== (ratings.overallBase ?? player.overallBase) ||
      player.overallCurrent !== ratings.overallCurrent ||
      player.potential !== ratings.potential
    ) {
      await tx.player.update({
        data: {
          overallBase: ratings.overallBase ?? player.overallBase,
          overallCurrent: ratings.overallCurrent,
          potential: ratings.potential,
        },
        where: {
          id: player.id,
        },
      });
    }

    const normalizedExpiry = normalizeContractExpiryDate(player.id, player.age, club.clubKind, player.contract?.expiresAt ?? null);

    if (
      player.contract &&
      player.contract.valueMinor === valueMinor &&
      player.contract.releaseClauseMinor === releaseClauseMinor &&
      player.contract.expiresAt.getTime() === normalizedExpiry.getTime()
    ) {
      continue;
    }

    await tx.playerContract.upsert({
      create: {
        expiresAt: normalizedExpiry,
        playerId: player.id,
        releaseClauseMinor,
        salaryMinor,
        valueMinor,
      },
      update: {
        expiresAt: normalizedExpiry,
        releaseClauseMinor,
        salaryMinor,
        valueMinor,
      },
      where: {
        playerId: player.id,
      },
    });
  }
}

function normalizeContractExpiryDate(
  playerId: string,
  age: number,
  clubKind: 'BOT' | 'HUMAN',
  currentExpiry: Date | null,
) {
  if (currentExpiry && currentExpiry.getUTCFullYear() < 2030) {
    return currentExpiry;
  }
  return buildPlayerContractExpiryDate(playerId, age, clubKind);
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
  club: {
    include: {
      division: true,
    },
  },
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
    divisionLevel: player.club.division?.level ?? 'WILAYA',
    fatigue: player.fatigue,
    form: player.form,
    id: player.id,
    askingPriceMinor: player.askingPriceMinor,
    isTransferListed: player.isTransferListed,
    jerseyNumber: player.jerseyNumber,
    matchesPlayedThisDivisionCycle: player.matchesPlayedThisDivisionCycle,
    matchesSincePromotion: player.matchesSincePromotion,
    morale: player.morale,
    overallBase: player.overallBase,
    overallCurrent: resolveVisiblePlayerOverall({
      attributes: mapPlayerAttributes(player),
      overallCurrent: player.overallCurrent,
      position: player.position,
    }),
    personality: player.personality,
    position: player.position,
    potential: player.potential,
    preferredFoot: player.preferredFoot,
    ratingTrendTags: player.ratingTrendTags,
    status: player.status as SquadPlayerStatus,
    transferListedAt: player.transferListedAt,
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
