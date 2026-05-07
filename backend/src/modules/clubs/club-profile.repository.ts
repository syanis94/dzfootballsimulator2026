import { Prisma, type PrismaClient } from '@prisma/client';

import { buildTrophyOffice, type ClubTrophyRecord, type TrophyClub, type TrophySector, type TrophyType } from '../trophies/trophy.service.js';
import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { resolveVisiblePlayerOverall } from '../squad/player-overall.js';
import { calculateTeamOverall } from '../squad/team-overall.js';
import { resolveClubAssets } from './club-assets.js';
import {
  buildClubProfileStats,
  type ClubProfile,
  type ClubProfileRecentMatch,
  type ClubProfileRepository,
  type ClubProfileStatsInputMatch,
} from './club-profile.service.js';

const clubProfileInclude = {
  division: {
    select: {
      id: true,
      level: true,
      name: true,
      region: {
        select: {
          name: true,
        },
      },
      sector: true,
      wilaya: {
        select: {
          name: true,
        },
      },
    },
  },
  players: true,
  owner: {
    select: {
      managerName: true,
    },
  },
  region: {
    select: {
      name: true,
    },
  },
} satisfies Prisma.ClubInclude;

const clubProfileTrophyInclude = {
  season: {
    select: {
      code: true,
      id: true,
      name: true,
    },
  },
} satisfies Prisma.ClubTrophyInclude;

const clubProfileFixtureInclude = {
  awayClub: {
    select: {
      id: true,
      name: true,
    },
  },
  homeClub: {
    select: {
      id: true,
      name: true,
    },
  },
  match: {
    include: {
      events: true,
    },
  },
} satisfies Prisma.FixtureInclude;

type ClubProfileClub = Prisma.ClubGetPayload<{ include: typeof clubProfileInclude }>;
type ClubProfileFixture = Prisma.FixtureGetPayload<{ include: typeof clubProfileFixtureInclude }>;
type ClubProfileTrophyRecord = Prisma.ClubTrophyGetPayload<{ include: typeof clubProfileTrophyInclude }>;

export function createClubProfileRepository(prisma: PrismaClient): ClubProfileRepository {
  return {
    async findClubProfile(clubId) {
      const club = await prisma.club.findUnique({
        include: clubProfileInclude,
        where: {
          id: clubId,
        },
      });
      if (!club) {
        return null;
      }

      const [divisionStandings, playedFixtures, trophies] = await Promise.all([
        club.divisionId
          ? prisma.standing.findMany({
              where: {
                divisionId: club.divisionId,
              },
            })
          : prisma.standing.findMany({
              take: 1,
              where: {
                clubId,
              },
            }),
        prisma.fixture.findMany({
          include: clubProfileFixtureInclude,
          orderBy: [
            {
              matchday: 'asc',
            },
            {
              updatedAt: 'asc',
            },
          ],
          where: {
            OR: [
              {
                awayClubId: clubId,
              },
              {
                homeClubId: clubId,
              },
            ],
            match: {
              status: 'FINISHED',
            },
            status: 'PLAYED',
          },
        }),
        listClubTrophiesForProfile(prisma, club.id),
      ]);

      const playedFixturesAscending = playedFixtures
        .filter((fixture) => fixture.match?.homeScore != null && fixture.match.awayScore != null)
        .sort((left, right) => getFixtureTime(left) - getFixtureTime(right));
      const statsInput: ClubProfileStatsInputMatch[] = playedFixturesAscending.map((fixture) => ({
        awayClubId: fixture.awayClubId,
        awayScore: fixture.match?.awayScore ?? null,
        competitionType: fixture.competitionType,
        events: fixture.match?.events.map((event) => ({
          clubId: event.clubId,
          type: event.type,
        })),
        homeClubId: fixture.homeClubId,
        homeScore: fixture.match?.homeScore ?? null,
      }));

      const assets = resolveClubAssets(club);
      const trophyOffice = buildTrophyOffice({
        club: mapTrophyClub(club),
        records: trophies.map(mapClubTrophyRecord),
      });

      return {
        club: mapProfileClub(club, assets),
        recentMatches: playedFixturesAscending
          .slice()
          .sort((left, right) => getFixtureTime(right) - getFixtureTime(left))
          .slice(0, 8)
          .map((fixture) => mapRecentMatch(clubId, fixture))
          .filter((match): match is ClubProfileRecentMatch => Boolean(match)),
        standing: mapProfileStanding(clubId, divisionStandings),
        stats: buildClubProfileStats(clubId, statsInput),
        trophies: {
          recent: trophyOffice.recent.slice(0, 5),
          totals: trophyOffice.totals,
        },
      };
    },
  };
}

async function listClubTrophiesForProfile(prisma: PrismaClient, clubId: string) {
  try {
    return await prisma.clubTrophy.findMany({
      include: clubProfileTrophyInclude,
      orderBy: {
        wonAt: 'desc',
      },
      where: {
        clubId,
      },
    });
  } catch (error) {
    if (isOptionalClubTrophyTableError(error)) {
      return [];
    }

    throw error;
  }
}

export function isOptionalClubTrophyTableError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2021'
  ) || (
    typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === 'P2021'
  );
}

function mapProfileClub(
  club: ClubProfileClub,
  assets: ReturnType<typeof resolveClubAssets>,
): ClubProfile['club'] {
  const players = club.players ?? [];
  const playerRatings = players.map((player) => ({
    attributes: mapPlayerAttributes(player),
    id: player.id,
    overallCurrent: player.overallCurrent,
    position: player.position,
  }));
  const overalls = playerRatings.map((player) => resolveVisiblePlayerOverall(player));

  return {
    assets,
    awayKitId: club.awayKitId,
    awayKitUrl: assets.awayKit?.url ?? null,
    city: club.city,
    crestId: club.crestId,
    crestUrl: assets.crest?.url ?? null,
    divisionId: club.divisionId,
    divisionLevel: club.division?.level ?? null,
    divisionName: club.division?.name ?? null,
    foundedAt: club.createdAt.toISOString(),
    homeKitId: club.homeKitId,
    homeKitUrl: assets.homeKit?.url ?? null,
    id: club.id,
    kind: club.kind,
    managerName: resolveClubProfileManagerName(club),
    name: club.name,
    regionName: club.region?.name ?? club.division?.region?.name ?? null,
    sector: club.sector,
    squadAverageOverall: overalls.length > 0
      ? Math.round(overalls.reduce((sum, overall) => sum + overall, 0) / overalls.length)
      : 0,
    stadiumName: club.stadiumName,
    teamOverall: calculateTeamOverall(playerRatings),
    ultrasName: club.ultrasName,
    wilaya: club.wilaya,
  };
}

export function resolveClubProfileManagerName(club: {
  managerName?: string | null;
  owner?: {
    managerName?: string | null;
  } | null;
}) {
  return club.managerName ?? club.owner?.managerName ?? null;
}

function mapProfileStanding(clubId: string, standings: Array<{
  clubId: string;
  drawn: number;
  goalDifference: number;
  goalsAgainst: number;
  goalsFor: number;
  lost: number;
  played: number;
  points: number;
  won: number;
} & { createdAt: Date }>): ClubProfile['standing'] {
  const sorted = standings.slice().sort((left, right) =>
    right.points - left.points ||
    right.goalDifference - left.goalDifference ||
    right.goalsFor - left.goalsFor ||
    left.createdAt.getTime() - right.createdAt.getTime()
  );
  const index = sorted.findIndex((standing) => standing.clubId === clubId);
  if (index === -1) {
    return null;
  }

  const standing = sorted[index];
  return {
    drawn: standing.drawn,
    goalDifference: standing.goalDifference,
    goalsAgainst: standing.goalsAgainst,
    goalsFor: standing.goalsFor,
    lost: standing.lost,
    played: standing.played,
    points: standing.points,
    position: index + 1,
    won: standing.won,
  };
}

function mapRecentMatch(clubId: string, fixture: ClubProfileFixture): ClubProfileRecentMatch | null {
  const match = fixture.match;
  if (!match || match.homeScore == null || match.awayScore == null) {
    return null;
  }

  const isHome = fixture.homeClubId === clubId;
  const scoreFor = isHome ? match.homeScore : match.awayScore;
  const scoreAgainst = isHome ? match.awayScore : match.homeScore;

  return {
    awayClubId: fixture.awayClubId,
    awayClubName: fixture.awayClub?.name ?? 'Adversaire',
    awayScore: match.awayScore,
    competitionType: fixture.competitionType,
    homeClubId: fixture.homeClubId,
    homeClubName: fixture.homeClub?.name ?? 'Adversaire',
    homeScore: match.homeScore,
    id: fixture.id,
    isHome,
    matchday: fixture.matchday,
    opponentName: isHome
      ? fixture.awayClub?.name ?? 'Adversaire'
      : fixture.homeClub?.name ?? 'Adversaire',
    playedAt: match.playedAt?.toISOString() ?? fixture.scheduledAt?.toISOString() ?? null,
    result: scoreFor > scoreAgainst ? 'V' : scoreFor < scoreAgainst ? 'D' : 'N',
    scoreAgainst,
    scoreFor,
  };
}

function mapTrophyClub(club: ClubProfileClub): TrophyClub {
  return {
    id: club.id,
    name: club.name,
    regionName: club.region?.name ?? club.division?.region?.name ?? null,
    sector: (club.sector ?? club.division?.sector ?? null) as TrophySector | null,
    wilayaName: club.wilaya ?? club.division?.wilaya?.name ?? null,
  };
}

function mapClubTrophyRecord(record: ClubProfileTrophyRecord): ClubTrophyRecord {
  return {
    id: record.id,
    season: record.season,
    type: record.type as TrophyType,
    wonAt: record.wonAt,
  };
}

function getFixtureTime(fixture: ClubProfileFixture) {
  return (
    fixture.match?.playedAt?.getTime() ??
    fixture.scheduledAt?.getTime() ??
    fixture.updatedAt.getTime()
  );
}
