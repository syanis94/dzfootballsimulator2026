import type { Prisma, PrismaClient } from '@prisma/client';

import { AppError } from '../../http/app-error.js';
import { generateDoubleRoundRobinFixtures, getScheduledAtForFixture, REQUIRED_CLUB_COUNT } from '../competitions/schedule-generator.js';
import { BOOST_INITIAL_BALANCE, BOOST_TYPES, FACILITY_TYPES } from '../facilities/facilities-engine.js';
import { calculateClubEconomySummary } from '../gameplay/finance-bootstrap-service.js';
import { buildWilayaDivisionCode } from '../football-data/seed-plan.js';
import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { resolveVisiblePlayerOverall } from '../squad/player-overall.js';
import { buildStableClubAssetIds } from './club-assets.js';
import { calculateTeamOverall } from '../squad/team-overall.js';
import type { Club, ClubRepository, CreateClubInput } from './club.types.js';

type TransactionClient = Prisma.TransactionClient;

export function createClubRepository(prisma: PrismaClient): ClubRepository {
  return {
    async createForUser(userId, input) {
      return prisma.$transaction(async (tx) => {
        const activeSeason = await tx.season.findFirst({
          where: {
            isActive: true,
          },
        });
        if (!activeSeason) {
          throw new AppError(
            'La saison active est introuvable. Relance le seed football.',
            503,
            'GAME_DATA_NOT_READY',
          );
        }

        const wilaya = await tx.wilaya.findUnique({
          include: {
            region: true,
          },
          where: {
            name: input.wilaya,
          },
        });
        if (!wilaya) {
          throw new AppError(
            `Wilaya inconnue: ${input.wilaya}. Choisis une wilaya proposée par le jeu.`,
            400,
            'WILAYA_NOT_FOUND',
          );
        }

        const division = await findOrCreateWilayaDivision(tx, activeSeason.code, activeSeason.id, wilaya);
        await ensureDivisionBots(tx, division.id, wilaya);
        await ensureDivisionStandings(tx, activeSeason.id, division.id);
        await ensureDivisionFixtures(tx, activeSeason.id, division.id);

        const botToReplace = await findBestReplaceableBot(tx, division.id);
        if (!botToReplace) {
          const nextDivision = await createNextWilayaDivision(tx, activeSeason.code, activeSeason.id, wilaya);
          await ensureDivisionBots(tx, nextDivision.id, wilaya);
          await ensureDivisionStandings(tx, activeSeason.id, nextDivision.id);
          await ensureDivisionFixtures(tx, activeSeason.id, nextDivision.id);
          const fallbackBot = await findBestReplaceableBot(tx, nextDivision.id);
          if (!fallbackBot) {
            throw new Error('No replaceable bot slot could be created.');
          }
          return replaceBotWithHumanClub(tx, fallbackBot.id, userId, input, wilaya, nextDivision.id);
        }

        return replaceBotWithHumanClub(tx, botToReplace.id, userId, input, wilaya, division.id);
      });
    },
    async findByOwnerId(userId) {
      const club = await prisma.club.findUnique({
        include: clubInclude,
        where: {
          ownerId: userId,
        },
      });
      return club ? mapClub(club) : null;
    },
    async updateForOwnerId(userId, input) {
      const existingClub = await prisma.club.findUnique({
        select: {
          id: true,
        },
        where: {
          ownerId: userId,
        },
      });
      if (!existingClub) {
        return null;
      }

      const club = await prisma.club.update({
        data: {
          awayKitId: input.awayKitId,
          crestId: input.crestId,
          homeKitId: input.homeKitId,
          name: input.name,
          stadiumName: input.stadiumName,
          ultrasName: input.ultrasName,
        },
        include: clubInclude,
        where: {
          id: existingClub.id,
        },
      });
      return mapClub(club);
    },
  };
}

async function findOrCreateWilayaDivision(
  tx: TransactionClient,
  seasonCode: string,
  seasonId: string,
  wilaya: WilayaWithRegion,
) {
  const divisions = await tx.division.findMany({
    include: {
      clubs: true,
    },
    orderBy: {
      groupNumber: 'asc',
    },
    where: {
      level: 'WILAYA',
      seasonId,
      wilayaId: wilaya.id,
    },
  });
  const divisionWithBot = divisions.find((division) => division.clubs.some((club) => club.kind === 'BOT'));
  if (divisionWithBot) {
    return divisionWithBot;
  }
  const divisionWithSpace = divisions.find((division) => division.clubs.length < REQUIRED_CLUB_COUNT);
  if (divisionWithSpace) {
    return divisionWithSpace;
  }
  if (divisions[0]) {
    return divisions[0];
  }

  return createWilayaDivision(tx, seasonCode, seasonId, wilaya, 1);
}

async function createNextWilayaDivision(
  tx: TransactionClient,
  seasonCode: string,
  seasonId: string,
  wilaya: WilayaWithRegion,
) {
  const existing = await tx.division.findFirst({
    orderBy: {
      groupNumber: 'desc',
    },
    where: {
      level: 'WILAYA',
      seasonId,
      wilayaId: wilaya.id,
    },
  });

  return createWilayaDivision(tx, seasonCode, seasonId, wilaya, (existing?.groupNumber ?? 0) + 1);
}

async function createWilayaDivision(
  tx: TransactionClient,
  seasonCode: string,
  seasonId: string,
  wilaya: WilayaWithRegion,
  groupNumber: number,
) {
  const wilayaLeague = await tx.leagueLevel.findUnique({
    select: {
      id: true,
    },
    where: {
      code: 'ligue-wilaya',
    },
  });
  if (!wilayaLeague) {
    throw new AppError(
      'La Ligue Wilaya est introuvable. Relance le seed football.',
      503,
      'GAME_DATA_NOT_READY',
    );
  }

  return tx.division.create({
    data: {
      code: buildWilayaDivisionCode(wilaya.code, seasonCode, groupNumber),
      groupNumber,
      leagueLevelId: wilayaLeague.id,
      level: 'WILAYA',
      maxClubs: REQUIRED_CLUB_COUNT,
      name: `Ligue Wilaya ${wilaya.name} — Groupe ${groupNumber}`,
      regionId: wilaya.regionId,
      seasonId,
      sector: wilaya.sector,
      wilayaId: wilaya.id,
    },
  });
}

async function ensureDivisionBots(tx: TransactionClient, divisionId: string, wilaya: WilayaWithRegion) {
  const clubCount = await tx.club.count({
    where: {
      divisionId,
    },
  });
  const missingCount = REQUIRED_CLUB_COUNT - clubCount;
  if (missingCount <= 0) {
    return;
  }

  const profiles = await tx.botClubProfile.findMany({
    orderBy: {
      slug: 'asc',
    },
    take: missingCount,
    where: {
      wilayaId: wilaya.id,
    },
  });
  if (profiles.length < missingCount) {
    throw new AppError(
      `Données clubs insuffisantes pour ${wilaya.name}. Relance le seed football.`,
      503,
      'GAME_DATA_NOT_READY',
    );
  }

  await tx.club.createMany({
    data: profiles.map((profile, index) => ({
      ...buildStableClubAssetIds(profile.slug, clubCount + index),
      city: profile.city,
      divisionId,
      kind: 'BOT',
      managerName: profile.managerName,
      name: profile.name,
      ownerId: null,
      regionId: wilaya.regionId,
      sector: wilaya.sector,
      stadiumName: profile.stadiumName,
      ultrasName: profile.ultrasName,
      wilaya: wilaya.name,
      wilayaId: wilaya.id,
    })),
  });
}

async function ensureDivisionStandings(tx: TransactionClient, seasonId: string, divisionId: string) {
  const clubs = await tx.club.findMany({
    select: {
      id: true,
    },
    where: {
      divisionId,
    },
  });
  const existing = await tx.standing.findMany({
    select: {
      clubId: true,
    },
    where: {
      divisionId,
    },
  });
  const existingIds = new Set(existing.map((standing) => standing.clubId));
  const missing = clubs.filter((club) => !existingIds.has(club.id));
  if (missing.length === 0) {
    return;
  }

  await tx.standing.createMany({
    data: missing.map((club) => ({
      clubId: club.id,
      divisionId,
      seasonId,
    })),
  });
}

async function ensureDivisionFixtures(tx: TransactionClient, seasonId: string, divisionId: string) {
  const fixtureCount = await tx.fixture.count({
    where: {
      divisionId,
    },
  });
  if (fixtureCount > 0) {
    return;
  }

  const clubIds = await tx.club.findMany({
    orderBy: {
      createdAt: 'asc',
    },
    select: {
      id: true,
    },
    where: {
      divisionId,
    },
  });
  if (clubIds.length !== REQUIRED_CLUB_COUNT) {
    return;
  }

  const fixtures = generateDoubleRoundRobinFixtures(clubIds.map((club) => club.id));
  const slotIndexesByMatchday = new Map<number, number>();

  await tx.fixture.createMany({
    data: fixtures.map((fixture) => {
      const slotIndex = slotIndexesByMatchday.get(fixture.matchday) ?? 0;
      slotIndexesByMatchday.set(fixture.matchday, slotIndex + 1);

      return {
      awayClubId: fixture.awayClubId,
      divisionId,
      homeClubId: fixture.homeClubId,
      matchday: fixture.matchday,
      scheduledAt: getScheduledAtForFixture(fixture.matchday, slotIndex),
      seasonId,
      status: 'SCHEDULED',
      };
    }),
  });
}

async function findBestReplaceableBot(tx: TransactionClient, divisionId: string) {
  const bots = await tx.club.findMany({
    include: {
      standings: true,
    },
    where: {
      divisionId,
      kind: 'BOT',
    },
  });

  return bots.sort((left, right) => {
    const leftStanding = left.standings[0];
    const rightStanding = right.standings[0];
    return (
      (rightStanding?.points ?? 0) - (leftStanding?.points ?? 0) ||
      (rightStanding?.goalDifference ?? 0) - (leftStanding?.goalDifference ?? 0) ||
      (rightStanding?.goalsFor ?? 0) - (leftStanding?.goalsFor ?? 0) ||
      left.createdAt.getTime() - right.createdAt.getTime()
    );
  })[0] ?? null;
}

async function replaceBotWithHumanClub(
  tx: TransactionClient,
  clubId: string,
  userId: string,
  input: CreateClubInput,
  wilaya: WilayaWithRegion,
  divisionId: string,
) {
  await tx.player.deleteMany({
    where: {
      clubId,
    },
  });
  await tx.tactic.deleteMany({
    where: {
      clubId,
    },
  });
  const previousClub = await tx.club.findUnique({
    select: {
      name: true,
    },
    where: {
      id: clubId,
    },
  });

  const club = await tx.club.update({
    data: {
      awayKitId: input.awayKitId,
      city: input.city,
      crestId: input.crestId,
      divisionId,
      homeKitId: input.homeKitId,
      kind: 'HUMAN',
      name: input.name,
      ownerId: userId,
      regionId: wilaya.regionId,
      sector: wilaya.sector,
      managerName: null,
      stadiumName: input.stadiumName,
      ultrasName: input.ultrasName,
      wilaya: wilaya.name,
      wilayaId: wilaya.id,
    },
    include: clubInclude,
    where: {
      id: clubId,
    },
  });

  const now = new Date();
  await tx.clubFacility.createMany({
    data: FACILITY_TYPES.map((type) => ({
      clubId,
      level: 1,
      type,
    })),
    skipDuplicates: true,
  });
  await tx.clubBoostBalance.createMany({
    data: BOOST_TYPES.map((type) => ({
      balance: BOOST_INITIAL_BALANCE,
      clubId,
      id: `${clubId}:boost:${type}`,
      lastGeneratedAt: now,
      pending: 0,
      type,
    })),
    skipDuplicates: true,
  });

  await tx.user.update({
    data: {
      wilayaId: wilaya.id,
    },
    where: {
      id: userId,
    },
  });

  return mapClub(club, previousClub?.name ?? null);
}

const clubInclude = {
  _count: {
    select: {
      newsArticles: {
        where: {
          type: 'INTERVIEW_MANAGER',
        },
      },
    },
  },
  players: true,
  region: true,
  division: {
    select: {
      name: true,
    },
  },
} satisfies Prisma.ClubInclude;

type ClubWithRelations = Prisma.ClubGetPayload<{
  include: typeof clubInclude;
}>;

type WilayaWithRegion = Prisma.WilayaGetPayload<{
  include: {
    region: true;
  };
}>;

function mapClub(club: ClubWithRelations, previousBotName: string | null = null): Club {
  const players = club.players ?? [];
  const overalls = players.map((player) =>
    resolveVisiblePlayerOverall({
      attributes: mapPlayerAttributes(player),
      overallCurrent: player.overallCurrent,
      position: player.position,
    }),
  );

  return {
    awayKitId: club.awayKitId,
    budgetMinor: club.budgetMinor,
    city: club.city,
    createdAt: club.createdAt,
    crestId: club.crestId,
    divisionId: club.divisionId,
    divisionName: club.division?.name ?? null,
    economySummary: calculateClubEconomySummary({
      budgetMinor: club.budgetMinor,
      monthlyRevenueBase: club.monthlyRevenueBase,
      monthlySalaryBill: club.monthlySalaryBill,
      payrollPressureCycles: club.payrollPressureCycles,
      sponsorMonthlyIncomeMinor: club.sponsorMonthlyIncomeMinor,
      sponsorTier: club.sponsorTier,
      stadiumAvgAttendanceRate: club.stadiumAvgAttendanceRate,
      stadiumCapacity: club.stadiumCapacity,
      stadiumConcessionRate: club.stadiumConcessionRate,
      stadiumMaintenanceCostMinor: club.stadiumMaintenanceCostMinor,
      stadiumName: club.stadiumName,
      stadiumTicketPriceMinor: club.stadiumTicketPriceMinor,
      transferPressure: club.transferPressure,
    }),
    homeKitId: club.homeKitId,
    id: club.id,
    kind: club.kind,
    name: club.name,
    needsInterview: club._count.newsArticles === 0,
    ownerId: club.ownerId,
    previousBotName,
    regionName: club.region?.name ?? null,
    sector: club.sector,
    squadAverageOverall: overalls.length > 0
      ? Math.round(overalls.reduce((sum, overall) => sum + overall, 0) / overalls.length)
      : 0,
    stadiumName: club.stadiumName,
    teamOverall: calculateTeamOverall(
      players.map((player) => ({
        attributes: mapPlayerAttributes(player),
        id: player.id,
        overallCurrent: player.overallCurrent,
        position: player.position,
      })),
    ),
    ultrasName: club.ultrasName,
    updatedAt: club.updatedAt,
    wilaya: club.wilaya,
  };
}
