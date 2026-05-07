import type { Prisma, PrismaClient } from '@prisma/client';

import { AppError } from '../../http/app-error.js';
import {
  advanceWilayaCupAfterFixture,
  ALGERIA_CUP_ELIGIBLE_DIVISIONS,
  isCupFixtureEligibleForDivision,
  isManagedCupCompetition,
  REGIONAL_CUP_ELIGIBLE_DIVISIONS,
  resolveCupWinner,
  SECTOR_CUP_ELIGIBLE_DIVISIONS,
  toCompetitionFinanceType,
  WILAYA_CUP_ELIGIBLE_DIVISIONS,
} from '../competitions/wilaya-cup.js';
import { applyMatchFinanceUpdates } from '../finances/prisma-finance-service.js';
import { applyPostMatchGameplayUpdates } from '../gameplay/prisma-gameplay-service.js';
import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { resolveVisiblePlayerOverall } from '../squad/player-overall.js';
import type { MatchEngineTeam } from './match-engine.types.js';
import type {
  MatchSimulationRepository,
  SimulatableFixture,
  StandingDelta,
  StoredMatchSimulation,
} from './match-simulation.types.js';

type TransactionClient = Prisma.TransactionClient;

const fixtureInclude = {
  awayClub: {
    include: {
      players: true,
      tactics: true,
    },
  },
  homeClub: {
    include: {
      players: true,
      tactics: true,
    },
  },
  division: {
    select: {
      level: true,
    },
  },
  match: true,
} satisfies Prisma.FixtureInclude;

type FixtureWithRelations = Prisma.FixtureGetPayload<{ include: typeof fixtureInclude }>;
type ClubWithSimulationData = NonNullable<FixtureWithRelations['homeClub']>;

export function createMatchSimulationRepository(prisma: PrismaClient): MatchSimulationRepository {
  return {
    async findNextFixtureForManager(userId) {
      const club = await prisma.club.findFirst({
        select: {
          id: true,
        },
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      if (!club) {
        return null;
      }

      const fixture = await prisma.fixture.findFirst({
        include: fixtureInclude,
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
          AND: [
            {
              OR: [
                {
                  homeClubId: club.id,
                },
                {
                  awayClubId: club.id,
                },
              ],
            },
            {
              OR: [
                {
                  competitionType: {
                    equals: 'CHAMPIONSHIP',
                  },
                },
                {
                  competitionType: {
                    equals: 'FRIENDLY',
                  },
                },
                {
                  competitionType: 'ALGERIA_CUP',
                  division: {
                    level: {
                      in: [...ALGERIA_CUP_ELIGIBLE_DIVISIONS],
                    },
                  },
                },
                {
                  competitionType: 'REGIONAL_CUP',
                  division: {
                    level: {
                      in: [...REGIONAL_CUP_ELIGIBLE_DIVISIONS],
                    },
                  },
                },
                {
                  competitionType: 'SECTOR_CUP',
                  division: {
                    level: {
                      in: [...SECTOR_CUP_ELIGIBLE_DIVISIONS],
                    },
                  },
                },
                {
                  competitionType: 'WILAYA_CUP',
                  division: {
                    level: {
                      in: [...WILAYA_CUP_ELIGIBLE_DIVISIONS],
                    },
                  },
                },
              ],
            },
          ],
          status: 'SCHEDULED',
        },
      });

      const mappedFixture = fixture ? mapFixture(fixture) : null;
      return mappedFixture
        ? {
            ...mappedFixture,
            managerClubId: club.id,
          }
        : null;
    },
    async hasSubmittedMatchInterview(clubId, fixtureId, stage) {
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
    },
    async saveSimulation(simulation) {
      return prisma.$transaction(async (tx) => saveSimulationInTransaction(tx, simulation));
    },
  };
}

async function saveSimulationInTransaction(
  tx: TransactionClient,
  simulation: StoredMatchSimulation,
) {
  const currentFixture = await tx.fixture.findUnique({
    include: {
      division: {
        select: {
          level: true,
        },
      },
      match: true,
    },
    where: {
      id: simulation.fixture.id,
    },
  });

  if (!currentFixture) {
    throw new AppError('Match introuvable.', 404, 'MATCH_NOT_FOUND');
  }

  if (currentFixture.status === 'PLAYED' || currentFixture.match?.status === 'FINISHED') {
    throw new AppError('Ce match est déjà terminé.', 409, 'MATCH_ALREADY_PLAYED');
  }
  if (
    currentFixture.competitionType !== 'CHAMPIONSHIP' &&
    currentFixture.competitionType !== 'FRIENDLY' &&
    !isCupFixtureEligibleForDivision({
      competitionType: currentFixture.competitionType as never,
      divisionLevel: currentFixture.division?.level ?? 1,
    })
  ) {
    throw new AppError("Votre division n'est pas qualifiée pour cette coupe.", 409, 'CUP_NOT_QUALIFIED');
  }

  const match = await tx.match.create({
    data: {
      awayScore: simulation.match.awayScore,
      divisionId: simulation.fixture.divisionId,
      fixtureId: simulation.fixture.id,
      homeScore: simulation.match.homeScore,
      playedAt: simulation.match.playedAt,
      playerRatings: toJson(simulation.engineResult.playerRatings),
      seasonId: simulation.fixture.seasonId,
      seed: simulation.match.seed,
      stats: toJson(simulation.engineResult.stats),
      status: 'FINISHED',
    },
  });

  if (simulation.events.length > 0) {
    await tx.matchEvent.createMany({
      data: simulation.events.map((event) => ({
        clubId: event.clubId,
        description: event.description,
        matchId: match.id,
        metadata: event.metadata ? toJson(event.metadata) : undefined,
        minute: event.minute,
        playerId: event.playerId,
        relatedPlayerId: event.relatedPlayerId,
        type: event.type,
      })),
    });
  }

  const cupWinnerClubId = isManagedCupCompetition(simulation.fixture.competitionType)
    ? resolveCupWinner({
        awayClubId: simulation.fixture.awayClubId,
        awayScore: simulation.engineResult.score.away,
        fixtureId: simulation.fixture.id,
        homeClubId: simulation.fixture.homeClubId,
        homeScore: simulation.engineResult.score.home,
      })
    : null;

  await tx.fixture.update({
    data: {
      ...(cupWinnerClubId ? { cupWinnerClubId } : {}),
      status: 'PLAYED',
    },
    where: {
      id: simulation.fixture.id,
    },
  });
  if (simulation.fixture.competitionType === 'CHAMPIONSHIP') {
    await applyStandingDelta(tx, simulation.fixture, simulation.fixture.homeClubId, simulation.standingDeltas.home);
    await applyStandingDelta(tx, simulation.fixture, simulation.fixture.awayClubId, simulation.standingDeltas.away);
  }
  await applyPostMatchGameplayUpdates(tx, {
    clubIds: [simulation.fixture.homeClubId, simulation.fixture.awayClubId],
    competitionType: simulation.fixture.competitionType,
    divisionId: simulation.fixture.divisionId,
    playerRatings: simulation.engineResult.playerRatings,
  });
  await applyMatchFinanceUpdates(tx, {
    competition: toCompetitionFinanceType(simulation.fixture.competitionType),
    fixture: simulation.fixture,
    score: simulation.engineResult.score,
  });
  await advanceWilayaCupAfterFixture(tx, {
    fixtureId: simulation.fixture.id,
  });

  return {
    ...simulation.publicResult,
    matchId: match.id,
  };
}

async function applyStandingDelta(
  tx: TransactionClient,
  fixture: SimulatableFixture,
  clubId: string,
  delta: StandingDelta,
) {
  await tx.standing.upsert({
    create: {
      clubId,
      divisionId: fixture.divisionId,
      drawn: delta.drawn,
      goalDifference: delta.goalDifference,
      goalsAgainst: delta.goalsAgainst,
      goalsFor: delta.goalsFor,
      lost: delta.lost,
      played: delta.played,
      points: delta.points,
      seasonId: fixture.seasonId,
      won: delta.won,
    },
    update: {
      drawn: {
        increment: delta.drawn,
      },
      goalDifference: {
        increment: delta.goalDifference,
      },
      goalsAgainst: {
        increment: delta.goalsAgainst,
      },
      goalsFor: {
        increment: delta.goalsFor,
      },
      lost: {
        increment: delta.lost,
      },
      played: {
        increment: delta.played,
      },
      points: {
        increment: delta.points,
      },
      won: {
        increment: delta.won,
      },
    },
    where: {
      divisionId_clubId: {
        clubId,
        divisionId: fixture.divisionId,
      },
    },
  });
}

function mapFixture(fixture: FixtureWithRelations): SimulatableFixture | null {
  if (!fixture.homeClub || !fixture.homeClubId || !fixture.awayClub || !fixture.awayClubId) {
    return null;
  }

  return {
    away: mapClub(fixture.awayClub),
    awayClubId: fixture.awayClubId,
    competitionType: fixture.competitionType,
    cupRound: fixture.cupRound,
    cupRoundName: fixture.cupRoundName,
    cupTieNumber: fixture.cupTieNumber,
    cupWinnerClubId: fixture.cupWinnerClubId,
    divisionId: fixture.divisionId,
    hasFinishedMatch: fixture.match?.status === 'FINISHED',
    home: mapClub(fixture.homeClub),
    homeClubId: fixture.homeClubId,
    id: fixture.id,
    managerClubId: fixture.homeClubId,
    matchday: fixture.matchday,
    scheduledAt: fixture.scheduledAt,
    seasonId: fixture.seasonId,
    status: fixture.status,
  };
}

function mapClub(club: ClubWithSimulationData): MatchEngineTeam {
  const tactic = club.tactics[0];

  return {
    id: club.id,
    name: club.name,
    players: club.players.map((player) => ({
      fatigue: player.fatigue,
      id: player.id,
      morale: player.morale,
      name: player.displayName,
      overall: resolveVisiblePlayerOverall({
        attributes: mapPlayerAttributes(player),
        overallCurrent: player.overallCurrent,
        position: player.position,
      }),
      position: player.position,
    })),
    tactic: {
      mentality: tactic?.mentality ?? 'BALANCED',
      pressing: tactic?.pressing ?? 'MEDIUM',
      tempo: tactic?.tempo ?? 'NORMAL',
    },
  };
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function isMatchInterviewPayload(value: Prisma.JsonValue, fixtureId: string, stage: 'POST_MATCH' | 'PRE_MATCH') {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    value.fixtureId === fixtureId &&
    value.stage === stage
  );
}
