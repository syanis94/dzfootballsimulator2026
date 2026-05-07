import type { Prisma, PrismaClient } from '@prisma/client';

import { resolveClubAssets } from '../clubs/club-assets.js';
import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { resolveVisiblePlayerOverall } from '../squad/player-overall.js';
import type {
  MatchInterviewFixtureContext,
  MatchInterviewRepository,
  MatchInterviewStage,
  MatchInterviewStats,
} from './match-interview.types.js';

const interviewFixtureInclude = {
  awayClub: {
    include: {
      owner: {
        select: {
          managerName: true,
        },
      },
      players: true,
    },
  },
  division: {
    select: {
      name: true,
    },
  },
  homeClub: {
    include: {
      owner: {
        select: {
          managerName: true,
        },
      },
      players: true,
    },
  },
  match: true,
} satisfies Prisma.FixtureInclude;

type InterviewFixtureRecord = Prisma.FixtureGetPayload<{ include: typeof interviewFixtureInclude }>;
type InterviewClubRecord = NonNullable<InterviewFixtureRecord['homeClub']>;

export function createMatchInterviewRepository(prisma: PrismaClient): MatchInterviewRepository {
  async function findManagerClub(userId: string) {
    return prisma.club.findFirst({
      select: {
        id: true,
      },
      where: {
        kind: 'HUMAN',
        ownerId: userId,
      },
    });
  }

  async function mapWithManager(fixture: InterviewFixtureRecord, managerClubId: string) {
    const standingPositions = await readStandingPositions(prisma, fixture.divisionId);
    return mapFixture(fixture, managerClubId, standingPositions);
  }

  return {
    async applyPreMatchMoraleBoost(input) {
      await prisma.$transaction(async (tx) => {
        const players = await tx.player.findMany({
          select: {
            id: true,
            morale: true,
          },
          where: {
            clubId: input.clubId,
          },
        });
        const featuredPlayerIds = new Set(input.featuredPlayerIds);

        for (const player of players) {
          const moraleDelta =
            input.teamDelta + (featuredPlayerIds.has(player.id) ? input.featuredPlayerDelta : 0);

          await tx.player.update({
            data: {
              morale: clampMorale(player.morale + moraleDelta),
            },
            where: {
              id: player.id,
            },
          });
        }
      });
    },
    async findFixtureForManager(userId, fixtureId) {
      const club = await findManagerClub(userId);
      if (!club) {
        return null;
      }

      const fixture = await prisma.fixture.findFirst({
        include: interviewFixtureInclude,
        where: {
          id: fixtureId,
          OR: [
            {
              awayClubId: club.id,
            },
            {
              homeClubId: club.id,
            },
          ],
        },
      });

      return fixture ? mapWithManager(fixture, club.id) : null;
    },
    async findNextFixtureForManager(userId) {
      const club = await findManagerClub(userId);
      if (!club) {
        return null;
      }

      const fixture = await prisma.fixture.findFirst({
        include: interviewFixtureInclude,
        orderBy: [
          {
            scheduledAt: 'asc',
          },
          {
            matchday: 'asc',
          },
        ],
        where: {
          awayClubId: {
            not: null,
          },
          homeClubId: {
            not: null,
          },
          OR: [
            {
              awayClubId: club.id,
            },
            {
              homeClubId: club.id,
            },
          ],
          status: 'SCHEDULED',
        },
      });

      return fixture ? mapWithManager(fixture, club.id) : null;
    },
    async findPendingPostMatchFixtureForManager(userId) {
      const club = await findManagerClub(userId);
      if (!club) {
        return null;
      }

      const fixtures = await prisma.fixture.findMany({
        include: interviewFixtureInclude,
        orderBy: [
          {
            matchday: 'desc',
          },
          {
            updatedAt: 'desc',
          },
        ],
        take: 6,
        where: {
          awayClubId: {
            not: null,
          },
          homeClubId: {
            not: null,
          },
          match: {
            status: 'FINISHED',
          },
          OR: [
            {
              awayClubId: club.id,
            },
            {
              homeClubId: club.id,
            },
          ],
          status: 'PLAYED',
        },
      });

      for (const fixture of fixtures) {
        const hasPostInterview = await hasSubmittedInterview(prisma, club.id, fixture.id, 'POST_MATCH');
        if (!hasPostInterview) {
          return mapWithManager(fixture, club.id);
        }
      }

      return null;
    },
    async hasSubmittedInterview(clubId, fixtureId, stage) {
      return hasSubmittedInterview(prisma, clubId, fixtureId, stage);
    },
  };
}

async function hasSubmittedInterview(
  prisma: PrismaClient,
  clubId: string,
  fixtureId: string,
  stage: MatchInterviewStage,
) {
  const articles = await prisma.leagueNewsArticle.findMany({
    select: {
      payload: true,
    },
    where: {
      clubId,
      type: stage === 'PRE_MATCH' ? 'PRE_MATCH_INTERVIEW' : 'POST_MATCH_INTERVIEW',
    },
  });

  return articles.some((article) => isMatchInterviewPayload(article.payload, fixtureId, stage));
}

async function readStandingPositions(prisma: PrismaClient, divisionId: string) {
  const standings = await prisma.standing.findMany({
    include: {
      club: {
        select: {
          name: true,
        },
      },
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
      divisionId,
    },
  });

  return new Map(standings.map((standing, index) => [standing.clubId, index + 1]));
}

function mapFixture(
  fixture: InterviewFixtureRecord,
  managerClubId: string,
  standingPositions: Map<string, number>,
): MatchInterviewFixtureContext | null {
  if (!fixture.homeClub || !fixture.homeClubId || !fixture.awayClub || !fixture.awayClubId) {
    return null;
  }

  const managerIsHome = fixture.homeClubId === managerClubId;
  const managerClub = managerIsHome ? fixture.homeClub : fixture.awayClub;
  const opponentClub = managerIsHome ? fixture.awayClub : fixture.homeClub;
  const homeAssets = resolveClubAssets(fixture.homeClub);
  const awayAssets = resolveClubAssets(fixture.awayClub);

  return {
    awayClubId: fixture.awayClubId,
    awayClubName: fixture.awayClub.name,
    awayCrestUrl: awayAssets.crest?.url ?? null,
    awayManagerName: fixture.awayClub.owner?.managerName ?? fixture.awayClub.managerName,
    awayScore: fixture.match?.awayScore ?? null,
    awayTeamOverall: calculateClubOverall(fixture.awayClub),
    divisionId: fixture.divisionId,
    divisionName: fixture.division.name,
    hasFinishedMatch: fixture.match?.status === 'FINISHED' || fixture.status === 'PLAYED',
    homeClubId: fixture.homeClubId,
    homeClubName: fixture.homeClub.name,
    homeCrestUrl: homeAssets.crest?.url ?? null,
    homeManagerName: fixture.homeClub.owner?.managerName ?? fixture.homeClub.managerName,
    homeScore: fixture.match?.homeScore ?? null,
    homeTeamOverall: calculateClubOverall(fixture.homeClub),
    id: fixture.id,
    managerClubId,
    managerClubName: managerClub.name,
    managerIsHome,
    managerName: managerClub.owner?.managerName ?? managerClub.managerName ?? 'Le manager',
    managerStandingPosition: standingPositions.get(managerClub.id) ?? null,
    matchday: fixture.matchday,
    opponentClubId: opponentClub.id,
    opponentClubName: opponentClub.name,
    opponentPlayers: mapPlayers(opponentClub),
    opponentStandingPosition: standingPositions.get(opponentClub.id) ?? null,
    ownPlayers: mapPlayers(managerClub),
    playedAt: fixture.match?.playedAt ?? null,
    scheduledAt: fixture.scheduledAt,
    seasonId: fixture.seasonId,
    stats: readStats(fixture.match?.stats ?? null),
    status: fixture.status,
  };
}

function mapPlayers(club: InterviewClubRecord) {
  return club.players
    .map((player) => ({
      id: player.id,
      name: player.displayName,
      overall: resolveVisiblePlayerOverall({
        attributes: mapPlayerAttributes(player),
        overallCurrent: player.overallCurrent,
        position: player.position,
      }),
      position: player.position,
    }))
    .sort((left, right) => right.overall - left.overall)
    .slice(0, 5);
}

function calculateClubOverall(club: InterviewClubRecord) {
  const players = mapPlayers(club);
  if (players.length === 0) {
    return club.squadStrength;
  }

  return Math.round(players.reduce((sum, player) => sum + player.overall, 0) / players.length);
}

function readStats(value: Prisma.JsonValue | null): MatchInterviewStats | null {
  if (!isRecord(value) || !isRecord(value.home) || !isRecord(value.away)) {
    return null;
  }

  return {
    away: readTeamStats(value.away),
    home: readTeamStats(value.home),
  };
}

function readTeamStats(value: Record<string, unknown>) {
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

function clampMorale(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function isMatchInterviewPayload(value: Prisma.JsonValue, fixtureId: string, stage: MatchInterviewStage) {
  return (
    isRecord(value) &&
    value.fixtureId === fixtureId &&
    value.stage === stage
  );
}
