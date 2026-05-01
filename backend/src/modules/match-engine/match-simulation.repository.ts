import type { Prisma, PrismaClient } from '@prisma/client';

import { AppError } from '../../http/app-error.js';
import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { calculatePlayerOverall } from '../squad/player-overall.js';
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
            matchday: 'asc',
          },
          {
            scheduledAt: 'asc',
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
              homeClubId: club.id,
            },
            {
              awayClubId: club.id,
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

  await tx.fixture.update({
    data: {
      status: 'PLAYED',
    },
    where: {
      id: simulation.fixture.id,
    },
  });
  await applyStandingDelta(tx, simulation.fixture, simulation.fixture.homeClubId, simulation.standingDeltas.home);
  await applyStandingDelta(tx, simulation.fixture, simulation.fixture.awayClubId, simulation.standingDeltas.away);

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
      overall: calculatePlayerOverall(player.position, mapPlayerAttributes(player)),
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
