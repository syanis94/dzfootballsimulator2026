import type { Prisma, PrismaClient } from '@prisma/client';

import { generateDoubleRoundRobinFixtures, REQUIRED_CLUB_COUNT } from './schedule-generator.js';
import type { CompetitionRepository, MySeason } from './competition.types.js';

type TransactionClient = Prisma.TransactionClient;

export function createCompetitionRepository(prisma: PrismaClient): CompetitionRepository {
  return {
    async ensureMySeason(userId) {
      return prisma.$transaction(async (tx) => {
        const humanClub = await tx.club.findFirst({
          where: {
            ownerId: userId,
            kind: 'HUMAN',
          },
        });

        if (!humanClub) {
          return null;
        }

        const season = await tx.season.findFirst({
          orderBy: {
            startsAt: 'asc',
          },
          where: {
            isActive: true,
          },
        });

        if (!season) {
          throw new Error('Active season is missing. Run the football core seed first.');
        }

        const division = await ensureDivisionForHumanClub(tx, humanClub.id, season.id);
        const clubs = await ensureDivisionHasRequiredClubs(tx, division.id, humanClub.id);
        await ensureFixtures(tx, division.id, season.id, clubs.map((club) => club.id));
        await ensureStandings(tx, division.id, season.id, clubs.map((club) => club.id));

        return readMySeason(tx, division.id, season.id, humanClub.id, clubs.map((club) => club.id));
      });
    },
  };
}

async function ensureDivisionForHumanClub(
  tx: TransactionClient,
  humanClubId: string,
  seasonId: string,
) {
  const currentClub = await tx.club.findUnique({
    where: {
      id: humanClubId,
    },
  });

  if (currentClub?.divisionId) {
    const division = await tx.division.findUnique({
      where: {
        id: currentClub.divisionId,
      },
    });
    if (division) {
      return division;
    }
  }

  const candidateDivisions = await tx.division.findMany({
    include: {
      _count: {
        select: {
          clubs: true,
        },
      },
    },
    orderBy: {
      createdAt: 'asc',
    },
    where: {
      seasonId,
    },
  });
  const reusableDivision = candidateDivisions.find(
    (candidateDivision) => candidateDivision._count.clubs < REQUIRED_CLUB_COUNT,
  );

  const division =
    reusableDivision ??
    (await tx.division.create({
      data: {
        code: `dz-d1-${Date.now()}-${humanClubId.slice(0, 6)}`,
        level: 'D1',
        name: 'Division DZ 1',
        seasonId,
      },
    }));

  await tx.club.update({
    data: {
      divisionId: division.id,
    },
    where: {
      id: humanClubId,
    },
  });

  return division;
}

async function ensureDivisionHasRequiredClubs(
  tx: TransactionClient,
  divisionId: string,
  humanClubId: string,
) {
  const existingClubs = await tx.club.findMany({
    orderBy: {
      createdAt: 'asc',
    },
    where: {
      divisionId,
    },
  });

  if (existingClubs.length >= REQUIRED_CLUB_COUNT) {
    const humanClub = existingClubs.find((club) => club.id === humanClubId);
    const otherClubs = existingClubs.filter((club) => club.id !== humanClubId);
    const playableClubs = humanClub ? [humanClub, ...otherClubs] : otherClubs;

    return playableClubs.slice(0, REQUIRED_CLUB_COUNT);
  }

  const botProfiles = await tx.botClubProfile.findMany({
    orderBy: {
      slug: 'asc',
    },
  });
  const existingNames = new Set(existingClubs.map((club) => club.name));
  const missingCount = REQUIRED_CLUB_COUNT - existingClubs.length;
  const profilesToCreate = botProfiles
    .filter((profile) => !existingNames.has(profile.name))
    .slice(0, missingCount);

  if (profilesToCreate.length < missingCount) {
    throw new Error(`Not enough bot club profiles to complete a ${REQUIRED_CLUB_COUNT}-team division.`);
  }

  await tx.club.createMany({
    data: profilesToCreate.map((profile) => ({
      awayKitId: 'away-01',
      city: profile.city,
      crestId: 'crest-01',
      divisionId,
      homeKitId: 'home-01',
      kind: 'BOT',
      name: profile.name,
      ownerId: null,
      stadiumName: profile.stadiumName,
      ultrasName: profile.ultrasName,
      wilaya: profile.wilaya,
    })),
    skipDuplicates: true,
  });

  return tx.club.findMany({
    orderBy: {
      createdAt: 'asc',
    },
    take: REQUIRED_CLUB_COUNT,
    where: {
      divisionId,
    },
  });
}

async function ensureFixtures(
  tx: TransactionClient,
  divisionId: string,
  seasonId: string,
  clubIds: string[],
) {
  const existingFixtureCount = await tx.fixture.count({
    where: {
      divisionId,
    },
  });
  const expectedFixtureCount = clubIds.length * (clubIds.length - 1);
  const lastFixture = await tx.fixture.findFirst({
    orderBy: {
      matchday: 'desc',
    },
    select: {
      matchday: true,
    },
    where: {
      divisionId,
    },
  });

  if (existingFixtureCount === expectedFixtureCount && lastFixture?.matchday === (clubIds.length - 1) * 2) {
    return;
  }

  if (existingFixtureCount > 0) {
    await tx.fixture.deleteMany({
      where: {
        divisionId,
      },
    });
  }

  const generatedFixtures = generateDoubleRoundRobinFixtures(clubIds);

  await tx.fixture.createMany({
    data: generatedFixtures.map((fixture) => ({
      awayClubId: fixture.awayClubId,
      divisionId,
      homeClubId: fixture.homeClubId,
      matchday: fixture.matchday,
      seasonId,
      status: 'SCHEDULED',
    })),
  });
}

async function ensureStandings(
  tx: TransactionClient,
  divisionId: string,
  seasonId: string,
  clubIds: string[],
) {
  await tx.standing.deleteMany({
    where: {
      clubId: {
        notIn: clubIds,
      },
      divisionId,
    },
  });

  const existingStandings = await tx.standing.findMany({
    select: {
      clubId: true,
    },
    where: {
      divisionId,
    },
  });
  const existingClubIds = new Set(existingStandings.map((standing) => standing.clubId));
  const missingClubIds = clubIds.filter((clubId) => !existingClubIds.has(clubId));

  if (missingClubIds.length === 0) {
    return;
  }

  await tx.standing.createMany({
    data: missingClubIds.map((clubId) => ({
      clubId,
      divisionId,
      seasonId,
    })),
  });
}

async function readMySeason(
  tx: TransactionClient,
  divisionId: string,
  seasonId: string,
  humanClubId: string,
  clubIds: string[],
): Promise<MySeason> {
  const division = await tx.division.findUniqueOrThrow({
    include: {
      _count: {
        select: {
          clubs: true,
        },
      },
    },
    where: {
      id: divisionId,
    },
  });
  const season = await tx.season.findUniqueOrThrow({
    where: {
      id: seasonId,
    },
  });
  const standings = await tx.standing.findMany({
    include: {
      club: true,
    },
    orderBy: [
      {
        points: 'desc',
      },
      {
        goalDifference: 'desc',
      },
      {
        goalsFor: 'desc',
      },
      {
        club: {
          name: 'asc',
        },
      },
    ],
    where: {
      clubId: {
        in: clubIds,
      },
      divisionId,
    },
  });
  const scheduledFixtures = await tx.fixture.findMany({
    include: {
      awayClub: true,
      homeClub: true,
    },
    orderBy: [
      {
        matchday: 'asc',
      },
      {
        createdAt: 'asc',
      },
    ],
    where: {
      divisionId,
      matchday: {
        gte: division.currentMatchday,
      },
      OR: [
        {
          homeClubId: humanClubId,
        },
        {
          awayClubId: humanClubId,
        },
      ],
      status: 'SCHEDULED',
    },
  });
  const nextFixture = scheduledFixtures[0] ?? null;
  const scheduledMatches = scheduledFixtures.map((fixture) => ({
    awayClubName: fixture.awayClub.name,
    homeClubName: fixture.homeClub.name,
    id: fixture.id,
    matchday: fixture.matchday,
  }));

  return {
    currentMatchday: division.currentMatchday,
    division: {
      clubCount: clubIds.length,
      code: division.code,
      id: division.id,
      level: division.level,
      name: division.name,
    },
    nextMatch: nextFixture
      ? {
          awayClubName: nextFixture.awayClub.name,
          homeClubName: nextFixture.homeClub.name,
          id: nextFixture.id,
          matchday: nextFixture.matchday,
        }
      : null,
    scheduledMatches,
    season: {
      code: season.code,
      id: season.id,
      name: season.name,
    },
    standings: standings.map((standing, index) => ({
      clubId: standing.clubId,
      clubName: standing.club.name,
      drawn: standing.drawn,
      goalDifference: standing.goalDifference,
      goalsAgainst: standing.goalsAgainst,
      goalsFor: standing.goalsFor,
      lost: standing.lost,
      played: standing.played,
      points: standing.points,
      position: index + 1,
      won: standing.won,
    })),
  };
}
