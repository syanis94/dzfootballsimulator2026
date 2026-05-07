import type { Prisma, PrismaClient } from '@prisma/client';

import {
  applyClubDivisionTransition,
  applyPostMatchGameplayUpdates,
  recalculateClubPayrolls,
} from '../gameplay/prisma-gameplay-service.js';
import { applyMatchFinanceUpdates, applySeasonFinanceSettlement } from '../finances/prisma-finance-service.js';
import { getDivisionRank, type DivisionLevelCode } from '../gameplay/gameplay.constants.js';
import { simulateMatch } from '../match-engine/match-engine.js';
import type { MatchEngineTeam } from '../match-engine/match-engine.types.js';
import { getMatchFullTimeAt, MATCH_LIVE_DURATION_MS } from '../match-engine/match-timing.constants.js';
import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { resolveVisiblePlayerOverall } from '../squad/player-overall.js';
import {
  advanceWilayaCupAfterFixture,
  ensureWilayaCupSchedule,
  isCupFixtureEligibleForDivision,
  isManagedCupCompetition,
  resolveCupWinner,
  toCompetitionFinanceType,
} from '../competitions/wilaya-cup.js';
import {
  generateDoubleRoundRobinFixtures,
  getScheduledAtForSeasonFixture,
  REQUIRED_CLUB_COUNT,
} from '../competitions/schedule-generator.js';
import {
  planPromotionRelegation,
  rankStandings,
  type DivisionMovement,
  type StandingInput,
} from './promotion-relegation.js';
import { recordClubTrophy } from '../trophies/trophy.repository.js';
import { resolveChampionshipTrophyType } from '../trophies/trophy.service.js';

type TransactionClient = Prisma.TransactionClient;
const rolloverSeasonInclude = {
  divisions: {
    include: {
      clubs: {
        select: {
          id: true,
          name: true,
        },
      },
      standings: {
        include: {
          club: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  },
  fixtures: {
    select: {
      status: true,
    },
  },
} satisfies Prisma.SeasonInclude;

type RolloverSeason = Prisma.SeasonGetPayload<{ include: typeof rolloverSeasonInclude }>;
type RolloverDivision = RolloverSeason['divisions'][number];
type RolloverMovement = DivisionMovement & {
  clubName: string;
};
type RolloverSeasonSummary = {
  fixturesCreated: number;
  nextSeasonCode: string;
  nextSeasonId: string;
  previousSeasonCode: string;
  previousSeasonId: string;
  promoted: number;
  relegated: number;
  stayed: number;
  targetDivisions: number;
};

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
  const fullTimeCutoff = new Date(now.getTime() - MATCH_LIVE_DURATION_MS);
  const fixtures = await prisma.fixture.findMany({
    include: {
      awayClub: {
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
        lte: fullTimeCutoff,
      },
      status: 'SCHEDULED',
    },
  });

  const playedFixtureIds = await prisma.$transaction(async (tx) => {
    const playedMatchdays = new Map<string, number>();
    const playedDivisionIds = new Set<string>();
    const playedIds: string[] = [];

    for (const fixture of fixtures) {
      if (
        fixture.competitionType !== 'CHAMPIONSHIP' &&
        !isCupFixtureEligibleForDivision({
          competitionType: fixture.competitionType,
          divisionLevel: fixture.division.level,
        })
      ) {
        continue;
      }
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
          playedAt: getMatchFullTimeAt(fixture.scheduledAt, now),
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
      const cupWinnerClubId = isManagedCupCompetition(fixture.competitionType)
        ? resolveCupWinner({
            awayClubId: fixture.awayClubId,
            awayScore: engineResult.score.away,
            fixtureId: fixture.id,
            homeClubId: fixture.homeClubId,
            homeScore: engineResult.score.home,
          })
        : null;
      await tx.fixture.update({
        data: {
          ...(cupWinnerClubId ? { cupWinnerClubId } : {}),
          status: 'PLAYED',
        },
        where: {
          id: fixture.id,
        },
      });
      if (fixture.competitionType === 'CHAMPIONSHIP') {
        await updateStandingAfterMatch(tx, fixture.seasonId, fixture.divisionId, fixture.homeClubId, {
          against: engineResult.score.away,
          for: engineResult.score.home,
        });
        await updateStandingAfterMatch(tx, fixture.seasonId, fixture.divisionId, fixture.awayClubId, {
          against: engineResult.score.home,
          for: engineResult.score.away,
        });
      }
      await applyPostMatchGameplayUpdates(tx, {
        clubIds: [fixture.homeClubId, fixture.awayClubId],
        divisionId: fixture.divisionId,
        playerRatings: engineResult.playerRatings,
      });
      await applyMatchFinanceUpdates(tx, {
        competition: toCompetitionFinanceType(fixture.competitionType),
        fixture: {
          awayClubId: fixture.awayClubId,
          homeClubId: fixture.homeClubId,
          id: fixture.id,
          seasonId: fixture.seasonId,
        },
        score: engineResult.score,
      });
      await advanceWilayaCupAfterFixture(tx, {
        fixtureId: fixture.id,
      });
      if (fixture.competitionType === 'CHAMPIONSHIP') {
        playedMatchdays.set(
          fixture.divisionId,
          Math.max(playedMatchdays.get(fixture.divisionId) ?? 0, fixture.matchday),
        );
      }
      playedDivisionIds.add(fixture.divisionId);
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

    return {
      playedDivisionIds: Array.from(playedDivisionIds),
      playedIds,
    };
  });

  return {
    playedDivisionIds: playedFixtureIds.playedDivisionIds,
    playedFixtures: playedFixtureIds.playedIds.length,
  };
}

export async function rolloverSeasons(prisma: PrismaClient, now = new Date()) {
  const activeSeasons = await prisma.season.findMany({
    include: rolloverSeasonInclude,
    orderBy: {
      startsAt: 'asc',
    },
    where: {
      isActive: true,
    },
  });
  const eligibleSeasons = activeSeasons.filter((season) => isSeasonReadyForRollover(season, now));

  if (eligibleSeasons.length === 0) {
    return {
      rolledOver: false,
      message: 'Aucune saison terminée à traiter.',
    };
  }

  const seasons: RolloverSeasonSummary[] = [];

  for (const season of eligibleSeasons) {
    seasons.push(await prisma.$transaction((tx) => rolloverSeason(tx, season)));
  }

  return {
    fixturesCreated: seasons.reduce((sum, season) => sum + season.fixturesCreated, 0),
    promoted: seasons.reduce((sum, season) => sum + season.promoted, 0),
    relegated: seasons.reduce((sum, season) => sum + season.relegated, 0),
    rolledOver: true,
    seasons,
    seasonsRolledOver: seasons.length,
    stayed: seasons.reduce((sum, season) => sum + season.stayed, 0),
    targetDivisions: seasons.reduce((sum, season) => sum + season.targetDivisions, 0),
  };
}

async function rolloverSeason(
  tx: TransactionClient,
  season: RolloverSeason,
): Promise<RolloverSeasonSummary> {
  const movements = buildSeasonMovements(season);
  const nextSeason = await ensureNextSeason(tx, season);
  await recordChampionshipTrophies(tx, season);
  await applySeasonFinanceSettlement(tx, {
    movements,
    seasonId: season.id,
  });
  const movementsByTargetLevel = groupMovementsByTargetLevel(movements);
  let fixturesCreated = 0;
  let targetDivisions = 0;

  for (const [targetLevel, targetMovements] of movementsByTargetLevel) {
    const sortedMovements = targetMovements.slice().sort(compareTargetMovements);
    const groupCount = Math.ceil(sortedMovements.length / REQUIRED_CLUB_COUNT);

    for (let groupIndex = 0; groupIndex < groupCount; groupIndex += 1) {
      const groupMovements = sortedMovements.slice(
        groupIndex * REQUIRED_CLUB_COUNT,
        (groupIndex + 1) * REQUIRED_CLUB_COUNT,
      );
      const division = await ensureNextSeasonDivision(tx, {
        groupNumber: groupIndex + 1,
        level: targetLevel,
        seasonId: nextSeason.id,
        seasonCode: nextSeason.code,
      });
      const clubIds = groupMovements.map((movement) => movement.clubId);

      await tx.club.updateMany({
        data: {
          divisionId: division.id,
        },
        where: {
          id: {
            in: clubIds,
          },
        },
      });
      await resetDivisionStandings(tx, division.id, nextSeason.id, clubIds);
      fixturesCreated += await resetDivisionFixtures(tx, division.id, nextSeason.id, nextSeason.startsAt, clubIds);
      fixturesCreated += await ensureWilayaCupSchedule(tx, {
        clubIds,
        divisionId: division.id,
        divisionLevel: targetLevel,
        seasonId: nextSeason.id,
        seasonStartsAt: nextSeason.startsAt,
      });
      targetDivisions += 1;

      for (const movement of groupMovements) {
        await applyClubDivisionTransition(tx, {
          clubId: movement.clubId,
          newDivisionLevel: movement.targetLevel,
          oldDivisionLevel: movement.currentLevel,
        });
      }
      await recalculateClubPayrolls(tx, clubIds);
    }
  }

  await updateStandingZoneFlags(tx, movements);
  await tx.division.updateMany({
    data: {
      status: 'FINISHED',
    },
    where: {
      seasonId: season.id,
    },
  });
  await tx.season.update({
    data: {
      isActive: false,
    },
    where: {
      id: season.id,
    },
  });

  return {
    fixturesCreated,
    nextSeasonCode: nextSeason.code,
    nextSeasonId: nextSeason.id,
    previousSeasonCode: season.code,
    previousSeasonId: season.id,
    promoted: movements.filter((movement) => movement.movement === 'PROMOTED').length,
    relegated: movements.filter((movement) => movement.movement === 'RELEGATED').length,
    stayed: movements.filter((movement) => movement.movement === 'STAYED').length,
    targetDivisions,
  };
}

function isSeasonReadyForRollover(season: RolloverSeason, now: Date) {
  if (season.endsAt.getTime() <= now.getTime()) {
    return true;
  }

  return season.fixtures.length > 0 && season.fixtures.every((fixture) => fixture.status === 'PLAYED');
}

function buildSeasonMovements(season: RolloverSeason): RolloverMovement[] {
  return season.divisions.flatMap((division) => {
    const standings = buildDivisionStandingInputs(division);
    if (standings.length === 0) {
      return [];
    }

    const movements = planPromotionRelegation({
      divisionId: division.id,
      level: division.level as DivisionLevelCode,
      standings,
    });
    const clubNameById = new Map(standings.map((standing) => [standing.clubId, standing.clubName ?? standing.clubId]));

    return movements.map((movement) => ({
      ...movement,
      clubName: clubNameById.get(movement.clubId) ?? movement.clubId,
    }));
  });
}

function buildDivisionStandingInputs(division: RolloverDivision): StandingInput[] {
  const standingsByClubId = new Map(division.standings.map((standing) => [standing.clubId, standing]));

  return division.clubs.map((club) => {
    const standing = standingsByClubId.get(club.id);

    return {
      clubId: club.id,
      clubName: standing?.club.name ?? club.name,
      goalDifference: standing?.goalDifference ?? 0,
      goalsFor: standing?.goalsFor ?? 0,
      points: standing?.points ?? 0,
    };
  });
}

async function recordChampionshipTrophies(tx: TransactionClient, season: RolloverSeason) {
  for (const division of season.divisions) {
    const champion = rankStandings(buildDivisionStandingInputs(division))[0];
    if (!champion) {
      continue;
    }

    const trophyType = resolveChampionshipTrophyType(division.level as DivisionLevelCode);
    if (!trophyType) {
      continue;
    }

    await recordClubTrophy(tx, {
      clubId: champion.clubId,
      seasonId: season.id,
      type: trophyType,
      wonAt: season.endsAt,
    });
  }
}

function groupMovementsByTargetLevel(movements: RolloverMovement[]) {
  const movementsByTargetLevel = new Map<DivisionLevelCode, RolloverMovement[]>();

  for (const movement of movements) {
    const targetMovements = movementsByTargetLevel.get(movement.targetLevel) ?? [];
    targetMovements.push(movement);
    movementsByTargetLevel.set(movement.targetLevel, targetMovements);
  }

  return Array.from(movementsByTargetLevel.entries()).sort(
    ([leftLevel], [rightLevel]) => getDivisionRank(leftLevel) - getDivisionRank(rightLevel),
  );
}

async function ensureNextSeason(tx: TransactionClient, season: RolloverSeason) {
  const nextCode = getNextSeasonCode(season.code);
  const nextName = getNextSeasonName(season.name);
  const startsAt = addDays(season.endsAt, 14);
  const seasonLength = Math.max(season.endsAt.getTime() - season.startsAt.getTime(), 42 * DAY_MS);
  const endsAt = new Date(startsAt.getTime() + seasonLength);

  return tx.season.upsert({
    create: {
      code: nextCode,
      endsAt,
      isActive: true,
      name: nextName,
      startsAt,
    },
    update: {
      isActive: true,
    },
    where: {
      code: nextCode,
    },
  });
}

async function ensureNextSeasonDivision(
  tx: TransactionClient,
  input: {
    groupNumber: number;
    level: DivisionLevelCode;
    seasonCode: string;
    seasonId: string;
  },
) {
  const code = `${input.seasonCode}-${input.level.toLowerCase()}-g${input.groupNumber}`;
  const existingDivision = await tx.division.findUnique({
    where: {
      code,
    },
  });

  if (existingDivision) {
    return existingDivision;
  }

  const leagueLevel = await tx.leagueLevel.findFirst({
    where: {
      level: input.level,
    },
  });

  return tx.division.create({
    data: {
      code,
      currentMatchday: 1,
      groupNumber: input.groupNumber,
      leagueLevelId: leagueLevel?.id ?? null,
      level: input.level,
      maxClubs: REQUIRED_CLUB_COUNT,
      name: `${getDivisionLevelName(input.level)} - Groupe ${input.groupNumber}`,
      seasonId: input.seasonId,
      status: 'ACTIVE',
    },
  });
}

async function resetDivisionStandings(
  tx: TransactionClient,
  divisionId: string,
  seasonId: string,
  clubIds: string[],
) {
  await tx.standing.deleteMany({
    where: {
      divisionId,
    },
  });

  if (clubIds.length === 0) {
    return;
  }

  await tx.standing.createMany({
    data: clubIds.map((clubId) => ({
      clubId,
      divisionId,
      seasonId,
    })),
  });
}

async function resetDivisionFixtures(
  tx: TransactionClient,
  divisionId: string,
  seasonId: string,
  seasonStartsAt: Date,
  clubIds: string[],
) {
  await tx.fixture.deleteMany({
    where: {
      divisionId,
    },
  });

  if (clubIds.length < 2) {
    return 0;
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

  return generatedFixtures.length;
}

async function updateStandingZoneFlags(tx: TransactionClient, movements: RolloverMovement[]) {
  const divisionIds = Array.from(new Set(movements.map((movement) => movement.divisionId)));

  for (const divisionId of divisionIds) {
    await tx.standing.updateMany({
      data: {
        isPromotionZone: false,
        isRelegationZone: false,
      },
      where: {
        divisionId,
      },
    });
  }

  for (const movement of movements) {
    await tx.standing.updateMany({
      data: {
        isPromotionZone: movement.movement === 'PROMOTED',
        isRelegationZone: movement.movement === 'RELEGATED',
      },
      where: {
        clubId: movement.clubId,
        divisionId: movement.divisionId,
      },
    });
  }
}

function compareTargetMovements(left: RolloverMovement, right: RolloverMovement) {
  return (
    movementPriority(left.movement) - movementPriority(right.movement) ||
    getDivisionRank(right.currentLevel) - getDivisionRank(left.currentLevel) ||
    left.position - right.position ||
    left.clubName.localeCompare(right.clubName)
  );
}

function movementPriority(movement: RolloverMovement['movement']) {
  if (movement === 'PROMOTED') return 0;
  if (movement === 'STAYED') return 1;
  return 2;
}

function getNextSeasonCode(code: string) {
  const year = code.match(/\d{4}/)?.[0];
  if (!year) {
    return `${code}-next`;
  }

  return code.replace(year, String(Number(year) + 1));
}

function getNextSeasonName(name: string) {
  const year = name.match(/\d{4}/)?.[0];
  if (!year) {
    return `${name} suivante`;
  }

  return name.replace(year, String(Number(year) + 1));
}

function getDivisionLevelName(level: DivisionLevelCode) {
  switch (level) {
    case 'D1':
    case 'NATIONAL1':
      return 'Ligue Nationale 1';
    case 'D2':
    case 'NATIONAL2':
      return 'Ligue Nationale 2';
    case 'NATIONAL3':
      return 'Ligue Nationale 3';
    case 'SECTOR':
      return 'Ligue Secteur';
    case 'REGIONAL':
      return 'Ligue Regionale';
    case 'WILAYA':
      return 'Ligue Wilaya';
  }
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

const DAY_MS = 24 * 60 * 60 * 1000;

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
