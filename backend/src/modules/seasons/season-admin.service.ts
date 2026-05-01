import type { Prisma, PrismaClient } from '@prisma/client';

import { simulateMatch } from '../match-engine/match-engine.js';
import type { MatchEngineTeam } from '../match-engine/match-engine.types.js';
import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { calculatePlayerOverall } from '../squad/player-overall.js';

type TransactionClient = Prisma.TransactionClient;
type AdminFixtureClub = {
  id: string;
  name: string;
  players: Prisma.PlayerGetPayload<Record<string, never>>[];
  tactics: Array<{
    mentality: 'ATTACKING' | 'BALANCED' | 'DEFENSIVE';
    pressing: 'HIGH' | 'LOW' | 'MEDIUM';
    tempo: 'FAST' | 'NORMAL' | 'SLOW';
  }>;
};

export async function simulateScheduledDay(prisma: PrismaClient, now = new Date()) {
  const fixtures = await prisma.fixture.findMany({
    include: {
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
    },
    orderBy: [
      {
        scheduledAt: 'asc',
      },
      {
        id: 'asc',
      },
    ],
    where: {
      awayClubId: {
        not: null,
      },
      homeClubId: {
        not: null,
      },
      scheduledAt: {
        lte: now,
      },
      status: 'SCHEDULED',
    },
  });

  const playedFixtureIds = await prisma.$transaction(async (tx) => {
    const playedMatchdays = new Map<string, number>();
    const playedIds: string[] = [];

    for (const fixture of fixtures) {
      if (!fixture.homeClub || !fixture.homeClubId || !fixture.awayClub || !fixture.awayClubId) {
        continue;
      }
      if (fixture.match?.status === 'FINISHED') {
        continue;
      }

      const seed = `${fixture.seasonId}:${fixture.id}:${fixture.matchday}:${fixture.homeClubId}:${fixture.awayClubId}`;
      const engineResult = simulateMatch({
        away: mapClub(fixture.awayClub),
        home: mapClub(fixture.homeClub),
        homeAdvantage: 5,
        seed,
      });

      const match = await tx.match.create({
        data: {
          awayScore: engineResult.score.away,
          divisionId: fixture.divisionId,
          fixtureId: fixture.id,
          homeScore: engineResult.score.home,
          playedAt: fixture.scheduledAt ?? now,
          playerRatings: toJson(engineResult.playerRatings),
          seasonId: fixture.seasonId,
          seed,
          stats: toJson(engineResult.stats),
          status: 'FINISHED',
        },
      });
      if (engineResult.events.length > 0) {
        await tx.matchEvent.createMany({
          data: engineResult.events.map((event) => ({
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
          id: fixture.id,
        },
      });
      await updateStandingAfterMatch(tx, fixture.seasonId, fixture.divisionId, fixture.homeClubId, {
        against: engineResult.score.away,
        for: engineResult.score.home,
      });
      await updateStandingAfterMatch(tx, fixture.seasonId, fixture.divisionId, fixture.awayClubId, {
        against: engineResult.score.home,
        for: engineResult.score.away,
      });
      playedMatchdays.set(
        fixture.divisionId,
        Math.max(playedMatchdays.get(fixture.divisionId) ?? 0, fixture.matchday),
      );
      playedIds.push(fixture.id);
    }

    for (const [divisionId, matchday] of playedMatchdays) {
      await tx.division.update({
        data: {
          currentMatchday: Math.max(1, matchday + 1),
        },
        where: {
          id: divisionId,
        },
      });
    }

    return playedIds;
  });

  return {
    playedFixtures: playedFixtureIds.length,
  };
}

export async function rolloverSeasons() {
  return {
    rolledOver: false,
    message: 'Aucune saison terminée à traiter.',
  };
}

async function updateStandingAfterMatch(
  tx: TransactionClient,
  seasonId: string,
  divisionId: string,
  clubId: string,
  goals: { against: number; for: number },
) {
  const didWin = goals.for > goals.against;
  const didDraw = goals.for === goals.against;
  const didLose = goals.for < goals.against;

  await tx.standing.upsert({
    create: {
      clubId,
      divisionId,
      drawn: didDraw ? 1 : 0,
      goalDifference: goals.for - goals.against,
      goalsAgainst: goals.against,
      goalsFor: goals.for,
      lost: didLose ? 1 : 0,
      played: 1,
      points: didWin ? 3 : didDraw ? 1 : 0,
      seasonId,
      won: didWin ? 1 : 0,
    },
    update: {
      drawn: {
        increment: didDraw ? 1 : 0,
      },
      goalDifference: {
        increment: goals.for - goals.against,
      },
      goalsAgainst: {
        increment: goals.against,
      },
      goalsFor: {
        increment: goals.for,
      },
      lost: {
        increment: didLose ? 1 : 0,
      },
      played: {
        increment: 1,
      },
      points: {
        increment: didWin ? 3 : didDraw ? 1 : 0,
      },
      won: {
        increment: didWin ? 1 : 0,
      },
    },
    where: {
      divisionId_clubId: {
        clubId,
        divisionId,
      },
    },
  });
}

function mapClub(club: AdminFixtureClub): MatchEngineTeam {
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
