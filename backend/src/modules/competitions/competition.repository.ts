import type { Prisma, PrismaClient } from '@prisma/client';

import { buildStableClubAssetIds, resolveClubAssets, resolveCrestUrl } from '../clubs/club-assets.js';
import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { resolveVisiblePlayerOverall } from '../squad/player-overall.js';
import { ensureWilayaCupSchedule, resolveCupCompetitionForDivision } from './wilaya-cup.js';
import {
  generateDoubleRoundRobinFixtures,
  getScheduledAtForSeasonFixture,
  REQUIRED_CLUB_COUNT,
} from './schedule-generator.js';
import type { CompetitionRepository, MySeason, MySeasonScheduledMatch, MySeasonTeamStats } from './competition.types.js';

type TransactionClient = Prisma.TransactionClient;

const calendarFixtureInclude = {
  awayClub: {
    include: {
      owner: true,
      players: true,
      tactics: {
        include: {
          slots: {
            include: {
              player: true,
            },
            orderBy: {
              sortOrder: 'asc',
            },
          },
        },
        take: 1,
      },
    },
  },
  homeClub: {
    include: {
      owner: true,
      players: true,
      tactics: {
        include: {
          slots: {
            include: {
              player: true,
            },
            orderBy: {
              sortOrder: 'asc',
            },
          },
        },
        take: 1,
      },
    },
  },
  match: {
    include: {
      events: {
        orderBy: [
          {
            minute: 'asc',
          },
          {
            createdAt: 'asc',
          },
        ],
      },
    },
  },
} satisfies Prisma.FixtureInclude;

type CalendarFixture = Prisma.FixtureGetPayload<{ include: typeof calendarFixtureInclude }>;
type CalendarClub = NonNullable<CalendarFixture['homeClub']>;
type CalendarPlayer = CalendarClub['players'][number];

type FixtureClubPair = {
  awayClubId: string | null;
  homeClubId: string | null;
};

type MatchdayFixtureState = {
  competitionType: 'ALGERIA_CUP' | 'CHAMPIONSHIP' | 'FRIENDLY' | 'REGIONAL_CUP' | 'SECTOR_CUP' | 'WILAYA_CUP';
  matchday: number;
  scheduledAt?: Date | string | null;
  status: 'PLAYED' | 'POSTPONED' | 'SCHEDULED';
};

export function fixturesMatchClubSet(fixtures: readonly FixtureClubPair[], clubIds: readonly string[]) {
  const expectedClubIds = new Set(clubIds);
  const expectedFixtureCount = clubIds.length * (clubIds.length - 1);

  if (expectedClubIds.size !== clubIds.length || fixtures.length !== expectedFixtureCount) {
    return false;
  }

  const directedPairs = new Set<string>();

  for (const fixture of fixtures) {
    if (!fixture.homeClubId || !fixture.awayClubId || fixture.homeClubId === fixture.awayClubId) {
      return false;
    }

    if (!expectedClubIds.has(fixture.homeClubId) || !expectedClubIds.has(fixture.awayClubId)) {
      return false;
    }

    const pairKey = `${fixture.homeClubId}->${fixture.awayClubId}`;
    if (directedPairs.has(pairKey)) {
      return false;
    }
    directedPairs.add(pairKey);
  }

  return directedPairs.size === expectedFixtureCount;
}

export function resolveManagerCurrentMatchday(
  managerFixtures: readonly MatchdayFixtureState[],
  divisionCurrentMatchday: number,
) {
  const championshipFixtures = managerFixtures
    .filter((fixture) => fixture.competitionType === 'CHAMPIONSHIP')
    .slice()
    .sort((left, right) => left.matchday - right.matchday);
  const nextUnplayedFixture = championshipFixtures.find((fixture) => fixture.status !== 'PLAYED');
  if (nextUnplayedFixture) {
    return nextUnplayedFixture.matchday;
  }

  const lastMatchday = championshipFixtures.reduce(
    (highestMatchday, fixture) => Math.max(highestMatchday, fixture.matchday),
    0,
  );

  return Math.max(divisionCurrentMatchday, lastMatchday + 1, 1);
}

export function resolveManagerNextFixture<TFixture extends MatchdayFixtureState>(
  managerFixtures: readonly TFixture[],
  managerCurrentMatchday: number,
) {
  const unplayedFixtures = managerFixtures.filter((fixture) => fixture.status !== 'PLAYED');
  const nextCompetitionFixture = unplayedFixtures.find(
    (fixture) => fixture.competitionType !== 'FRIENDLY' && fixture.matchday >= managerCurrentMatchday,
  );
  const datedCandidates = [
    ...unplayedFixtures.filter((fixture) => fixture.competitionType === 'FRIENDLY'),
    ...(nextCompetitionFixture ? [nextCompetitionFixture] : []),
  ];

  if (datedCandidates.length > 0) {
    return datedCandidates.slice().sort(compareNextFixtures)[0] ?? null;
  }

  return (
    unplayedFixtures[0] ??
    null
  );
}

function compareNextFixtures(left: MatchdayFixtureState, right: MatchdayFixtureState) {
  const leftTime = getFixtureScheduledTime(left);
  const rightTime = getFixtureScheduledTime(right);
  if (leftTime !== rightTime) {
    return leftTime - rightTime;
  }

  return left.matchday - right.matchday;
}

function getFixtureScheduledTime(fixture: MatchdayFixtureState) {
  if (!fixture.scheduledAt) {
    return Number.POSITIVE_INFINITY;
  }

  const value = fixture.scheduledAt instanceof Date
    ? fixture.scheduledAt.getTime()
    : new Date(fixture.scheduledAt).getTime();

  return Number.isNaN(value) ? Number.POSITIVE_INFINITY : value;
}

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
        const clubIds = clubs.map((club) => club.id);
        await ensureFixtures(tx, division.id, season.id, season.startsAt, clubIds);
        await ensureStandings(tx, division.id, season.id, clubs.map((club) => club.id));
        await ensureWilayaCupSchedule(tx, {
          clubIds,
          divisionId: division.id,
          divisionLevel: division.level,
          seasonId: season.id,
          seasonStartsAt: season.startsAt,
        });

        return readMySeason(tx, division.id, season.id, humanClub.id, clubIds);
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

  const humanWilaya = currentClub?.wilaya
    ? await tx.wilaya.findUnique({
        include: {
          region: true,
        },
        where: {
          name: currentClub.wilaya,
        },
      })
    : null;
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
      ...(humanWilaya
        ? {
            level: 'WILAYA',
            wilayaId: humanWilaya.id,
          }
        : {}),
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
        groupNumber: 1,
        level: humanWilaya ? 'WILAYA' : 'D1',
        maxClubs: REQUIRED_CLUB_COUNT,
        name: humanWilaya ? `Ligue Wilaya ${humanWilaya.name} — Groupe 1` : 'Division DZ 1',
        regionId: humanWilaya?.regionId ?? null,
        seasonId,
        sector: humanWilaya?.sector ?? null,
        wilayaId: humanWilaya?.id ?? null,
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
    const selectedClubs = playableClubs.slice(0, REQUIRED_CLUB_COUNT);
    const selectedClubIds = new Set(selectedClubs.map((club) => club.id));
    const overflowClubIds = existingClubs
      .filter((club) => !selectedClubIds.has(club.id) && club.kind === 'BOT')
      .map((club) => club.id);

    if (overflowClubIds.length > 0) {
      await tx.club.updateMany({
        data: {
          divisionId: null,
        },
        where: {
          id: {
            in: overflowClubIds,
          },
        },
      });
    }

    return selectedClubs;
  }

  const botProfiles = await tx.botClubProfile.findMany({
    orderBy: {
      slug: 'asc',
    },
    where: {
      OR: [
        {
          divisionId,
        },
        {
          divisionId: null,
        },
      ],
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
    data: profilesToCreate.map((profile, index) => ({
      ...buildStableClubAssetIds(profile.slug, existingClubs.length + index),
      city: profile.city,
      divisionId,
      kind: 'BOT',
      managerName: profile.managerName,
      name: profile.name,
      ownerId: null,
      regionId: profile.regionId,
      sector: profile.sector,
      stadiumName: profile.stadiumName,
      ultrasName: profile.ultrasName,
      wilaya: profile.wilaya,
      wilayaId: profile.wilayaId,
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
  seasonStartsAt: Date,
  clubIds: string[],
) {
  const existingFixtures = await tx.fixture.findMany({
    select: {
      awayClubId: true,
      homeClubId: true,
      match: {
        select: {
          id: true,
        },
      },
      matchday: true,
      status: true,
    },
    where: {
      competitionType: 'CHAMPIONSHIP',
      divisionId,
    },
  });
  const existingFixtureCount = existingFixtures.length;
  const expectedFixtureCount = clubIds.length * (clubIds.length - 1);
  const lastMatchday = existingFixtures.reduce(
    (highestMatchday, fixture) => Math.max(highestMatchday, fixture.matchday),
    0,
  );

  if (
    existingFixtureCount === expectedFixtureCount &&
    lastMatchday === (clubIds.length - 1) * 2 &&
    fixturesMatchClubSet(existingFixtures, clubIds)
  ) {
    await ensureFixtureKickoffTimes(tx, divisionId, seasonStartsAt);
    return;
  }

  if (existingFixtureCount > 0) {
    const hasStartedFixtures = existingFixtures.some(
      (fixture) => fixture.status !== 'SCHEDULED' || fixture.match,
    );
    if (hasStartedFixtures) {
      throw new Error('Division calendar cannot be regenerated after matches have started.');
    }

    await tx.fixture.deleteMany({
      where: {
        competitionType: 'CHAMPIONSHIP',
        divisionId,
      },
    });
  }

  const generatedFixtures = generateDoubleRoundRobinFixtures(clubIds);

  const slotIndexesByMatchday = new Map<number, number>();

  await tx.fixture.createMany({
    data: generatedFixtures.map((fixture) => {
      const slotIndex = slotIndexesByMatchday.get(fixture.matchday) ?? 0;
      slotIndexesByMatchday.set(fixture.matchday, slotIndex + 1);

      return {
        awayClubId: fixture.awayClubId,
        competitionType: 'CHAMPIONSHIP',
        divisionId,
        homeClubId: fixture.homeClubId,
        matchday: fixture.matchday,
        scheduledAt: getScheduledAtForSeasonFixture(fixture.matchday, slotIndex, seasonStartsAt),
        seasonId,
        status: 'SCHEDULED',
      };
    }),
  });
}

async function ensureFixtureKickoffTimes(tx: TransactionClient, divisionId: string, seasonStartsAt: Date) {
  const fixtures = await tx.fixture.findMany({
    orderBy: [
      {
        matchday: 'asc',
      },
      {
        createdAt: 'asc',
      },
    ],
    select: {
      id: true,
      matchday: true,
      scheduledAt: true,
      status: true,
    },
    where: {
      competitionType: 'CHAMPIONSHIP',
      divisionId,
    },
  });
  const slotIndexesByMatchday = new Map<number, number>();

  for (const fixture of fixtures) {
    const slotIndex = slotIndexesByMatchday.get(fixture.matchday) ?? 0;
    slotIndexesByMatchday.set(fixture.matchday, slotIndex + 1);
    const scheduledAt = getScheduledAtForSeasonFixture(fixture.matchday, slotIndex, seasonStartsAt);

    if (fixture.status !== 'SCHEDULED' || fixture.scheduledAt) {
      continue;
    }

    await tx.fixture.update({
      data: {
        scheduledAt,
      },
      where: {
        id: fixture.id,
      },
    });
  }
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
      region: true,
      wilaya: true,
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
  const calendarFixtures = await tx.fixture.findMany({
    include: calendarFixtureInclude,
    orderBy: [
      {
        matchday: 'asc',
      },
      {
        scheduledAt: 'asc',
      },
      {
        createdAt: 'asc',
      },
    ],
    where: {
      divisionId,
      seasonId,
    },
  });
  const divisionCupCompetition = resolveCupCompetitionForDivision(division.level);
  const playableFixtures = calendarFixtures.filter(
    (fixture) =>
      fixture.homeClub &&
      fixture.awayClub &&
      (fixture.competitionType === 'CHAMPIONSHIP' || fixture.competitionType === divisionCupCompetition),
  );

  // Load friendly fixtures for this club (no divisionId)
  const friendlyFixtures = await tx.fixture.findMany({
    include: calendarFixtureInclude,
    orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'asc' }],
    where: {
      competitionType: 'FRIENDLY' as never,
      status: { not: 'PLAYED' },
      OR: [{ homeClubId: humanClubId }, { awayClubId: humanClubId }],
    },
  });

  const playableFriendlies = friendlyFixtures.filter((f) => f.homeClub && f.awayClub);

  const managerFixtures = [
    ...playableFixtures.filter(
      (fixture) => fixture.homeClubId === humanClubId || fixture.awayClubId === humanClubId,
    ),
    ...playableFriendlies,
  ];
  const managerCurrentMatchday = resolveManagerCurrentMatchday(
    managerFixtures.filter((f) => f.competitionType !== ('FRIENDLY' as never)),
    division.currentMatchday,
  );
  const recentForm = await readRecentForm(tx, divisionId, humanClubId);
  const nextFixture = resolveManagerNextFixture(managerFixtures, managerCurrentMatchday);
  const scheduledMatches = [
    ...playableFixtures.map((fixture) => mapSeasonMatch(fixture, humanClubId)),
    ...playableFriendlies.map((fixture) => mapSeasonMatch(fixture, humanClubId)),
  ];

  return {
    currentMatchday: managerCurrentMatchday,
    division: {
      clubCount: clubIds.length,
      code: division.code,
      id: division.id,
      level: division.level,
      name: division.name,
      regionName: division.region?.name ?? null,
      sector: division.sector,
      wilayaName: division.wilaya?.name ?? null,
    },
    nextMatch: nextFixture ? mapSeasonMatch(nextFixture, humanClubId) : null,
    recentForm,
    scheduledMatches,
    season: {
      code: season.code,
      id: season.id,
      name: season.name,
    },
    standings: standings.map((standing, index) =>
      mapStandingRow(standing, index, division.level, standings.length, humanClubId),
    ),
  };
}

async function readRecentForm(
  tx: TransactionClient,
  divisionId: string,
  humanClubId: string,
): Promise<Array<'D' | 'N' | 'V'>> {
  const fixtures = await tx.fixture.findMany({
    include: {
      match: true,
    },
    orderBy: [
      {
        matchday: 'desc',
      },
      {
        updatedAt: 'desc',
      },
    ],
    take: 5,
    where: {
      divisionId,
      status: 'PLAYED',
      OR: [
        {
          homeClubId: humanClubId,
        },
        {
          awayClubId: humanClubId,
        },
      ],
    },
  });

  return fixtures.flatMap((fixture) => {
    if (!fixture.match) {
      return [];
    }
    const match = fixture.match;
    const isHome = fixture.homeClubId === humanClubId;
    const goalsFor = isHome ? match.homeScore : match.awayScore;
    const goalsAgainst = isHome ? match.awayScore : match.homeScore;
    if (goalsFor === null || goalsAgainst === null) {
      return [];
    }

    if (goalsFor > goalsAgainst) return ['V'];
    if (goalsFor === goalsAgainst) return ['N'];
    return ['D'];
  });
}

function mapSeasonMatch(fixture: CalendarFixture, humanClubId: string): MySeasonScheduledMatch {
  if (!fixture.homeClub || !fixture.homeClubId || !fixture.awayClub || !fixture.awayClubId) {
    throw new Error('Cannot map an incomplete fixture in season calendar.');
  }

  const homeStarters = buildLineup(fixture.homeClub);
  const awayStarters = buildLineup(fixture.awayClub);
  const homeAssets = resolveClubAssets(fixture.homeClub);
  const awayAssets = resolveClubAssets(fixture.awayClub);
  const status = fixture.status === 'PLAYED' || fixture.match?.status === 'FINISHED' ? 'PLAYED' : 'SCHEDULED';

  return {
    awayClubId: fixture.awayClubId,
    awayClubName: fixture.awayClub.name,
    awayCrestUrl: awayAssets.crest?.url ?? null,
    awayKitUrl: awayAssets.awayKit?.url ?? null,
    awayManagerName: getManagerName(fixture.awayClub),
    awayScore: fixture.match?.awayScore ?? null,
    awayStarters,
    awayTeamOverall: calculateLineupOverall(awayStarters, fixture.awayClub.squadStrength),
    competitionType: fixture.competitionType,
    cupRound: fixture.cupRound,
    cupRoundName: fixture.cupRoundName,
    homeClubId: fixture.homeClubId,
    homeClubName: fixture.homeClub.name,
    homeCrestUrl: homeAssets.crest?.url ?? null,
    homeKitUrl: homeAssets.homeKit?.url ?? null,
    homeManagerName: getManagerName(fixture.homeClub),
    homeScore: fixture.match?.homeScore ?? null,
    homeStarters,
    homeTeamOverall: calculateLineupOverall(homeStarters, fixture.homeClub.squadStrength),
    id: fixture.id,
    isCurrentUserMatch: fixture.homeClubId === humanClubId || fixture.awayClubId === humanClubId,
    matchday: fixture.matchday,
    playedAt: fixture.match?.playedAt?.toISOString() ?? null,
    scheduledAt: fixture.scheduledAt?.toISOString() ?? null,
    stats: readMatchStats(fixture.match?.stats ?? null),
    status,
    substitutions: [],
    summaryEvents: fixture.match?.events.map((event) => ({
      clubId: event.clubId,
      description: event.description,
      minute: event.minute,
      type: event.type,
    })) ?? [],
  };
}

function getManagerName(club: CalendarClub) {
  if (club.owner?.managerName) {
    return club.owner.managerName;
  }
  if (club.kind === 'BOT') {
    return club.managerName;
  }
  return null;
}

function buildLineup(club: CalendarClub) {
  const tacticPlayers = club.tactics[0]?.slots.flatMap((slotItem) => (slotItem.player ? [slotItem.player] : [])) ?? [];
  const fallbackPlayers = club.players
    .slice()
    .sort((left, right) => (left.jerseyNumber ?? 99) - (right.jerseyNumber ?? 99));
  const selectedPlayers = [];
  const selectedIds = new Set<string>();

  for (const player of [...tacticPlayers, ...fallbackPlayers]) {
    if (selectedIds.has(player.id)) {
      continue;
    }

    selectedPlayers.push(player);
    selectedIds.add(player.id);

    if (selectedPlayers.length === 11) {
      break;
    }
  }

  return selectedPlayers.map((player) => {
    const attributes = mapPlayerAttributes(player);
    const overall = resolveVisiblePlayerOverall({
      attributes,
      overallCurrent: player.overallCurrent,
      position: player.position,
    });

    return {
      displayName: player.displayName,
      id: player.id,
      jerseyNumber: player.jerseyNumber,
      overall,
      position: player.position,
    };
  });
}

function calculateLineupOverall(lineup: MySeasonScheduledMatch['homeStarters'], fallbackOverall: number) {
  if (lineup.length === 0) {
    return fallbackOverall;
  }

  const total = lineup.reduce((sum, player) => sum + player.overall, 0);
  return Math.round(total / lineup.length);
}

function readMatchStats(value: Prisma.JsonValue | null): MySeasonScheduledMatch['stats'] {
  if (!isRecord(value)) {
    return null;
  }

  const home = readTeamStats(value.home);
  const away = readTeamStats(value.away);

  return home && away ? { away, home } : null;
}

function readTeamStats(value: unknown): MySeasonTeamStats | null {
  if (!isRecord(value)) {
    return null;
  }

  return {
    fouls: readNumber(value.fouls),
    injuries: readNumber(value.injuries),
    possession: readNumber(value.possession),
    redCards: readNumber(value.redCards),
    shots: readNumber(value.shots),
    shotsOnTarget: readNumber(value.shotsOnTarget),
    xG: readNumber(value.xG),
    yellowCards: readNumber(value.yellowCards),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function mapStandingRow(
  standing: {
    club: {
      crestId: string;
      name: string;
    };
    clubId: string;
    drawn: number;
    goalDifference: number;
    goalsAgainst: number;
    goalsFor: number;
    lost: number;
    played: number;
    points: number;
    won: number;
  },
  index: number,
  level: 'D1' | 'D2' | 'NATIONAL1' | 'NATIONAL2' | 'NATIONAL3' | 'REGIONAL' | 'SECTOR' | 'WILAYA',
  totalRows: number,
  humanClubId: string,
) {
  const position = index + 1;
  const hasPromotion = level !== 'NATIONAL1' && level !== 'D1';
  const hasRelegation = level !== 'WILAYA';

  return {
    clubId: standing.clubId,
    clubName: standing.club.name,
    crestUrl: resolveCrestUrl(standing.club.crestId),
    drawn: standing.drawn,
    goalDifference: standing.goalDifference,
    goalsAgainst: standing.goalsAgainst,
    goalsFor: standing.goalsFor,
    isCurrentUserClub: standing.clubId === humanClubId,
    isPromotionZone: hasPromotion && position <= 3,
    isRelegationZone: hasRelegation && position > Math.max(0, totalRows - 3),
    lost: standing.lost,
    played: standing.played,
    points: standing.points,
    position,
    won: standing.won,
  };
}
