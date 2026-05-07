import type { Prisma } from '@prisma/client';

import { buildCupRewardTransactions } from '../finances/finance-engine.js';
import { createFinanceTransaction } from '../finances/finance.repository.js';
import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';
import { recordClubTrophy } from '../trophies/trophy.repository.js';
import { resolveCupTrophyType, type TrophyCupContext } from '../trophies/trophy.service.js';
import { FINAL_MATCHDAY, getScheduledAtForSeasonFixture } from './schedule-generator.js';

type TransactionClient = Prisma.TransactionClient;
type CupFixtureStatus = 'PLAYED' | 'SCHEDULED';
type FixtureCompetitionType = 'ALGERIA_CUP' | 'CHAMPIONSHIP' | 'FRIENDLY' | 'REGIONAL_CUP' | 'SECTOR_CUP' | 'WILAYA_CUP';
type ManagedCupCompetitionType = 'ALGERIA_CUP' | 'REGIONAL_CUP' | 'SECTOR_CUP' | 'WILAYA_CUP';
type RewardCupCompetitionType = Exclude<FixtureCompetitionType, 'CHAMPIONSHIP' | 'FRIENDLY'>;
type CupRoundFixture = Prisma.FixtureGetPayload<{ include: { match: true } }>;

export const WILAYA_CUP_FINAL_ROUND = 4;
export const ALGERIA_CUP_ELIGIBLE_DIVISIONS: readonly DivisionLevelCode[] = [
  'D1',
  'D2',
  'NATIONAL1',
  'NATIONAL2',
  'NATIONAL3',
];
export const REGIONAL_CUP_ELIGIBLE_DIVISIONS: readonly DivisionLevelCode[] = [
  'REGIONAL',
];
export const SECTOR_CUP_ELIGIBLE_DIVISIONS: readonly DivisionLevelCode[] = [
  'SECTOR',
];
export const WILAYA_CUP_ELIGIBLE_DIVISIONS: readonly DivisionLevelCode[] = [
  'WILAYA',
];
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MINIMUM_CLUB_MATCH_GAP_MS = 5 * HOUR_MS;
const ALGERIA_UTC_OFFSET_HOURS = 1;
const CUP_KICKOFF_MIN_LOCAL_MINUTES = 14 * 60;
const CUP_KICKOFF_MAX_LOCAL_MINUTES = 23 * 60;

const WILAYA_CUP_ROUND_NAMES: Record<number, string> = {
  1: 'Tour 1',
  2: 'Quarts de finale',
  3: 'Demi-finales',
  4: 'Finale',
};

const WILAYA_CUP_MATCHDAYS: Record<number, number> = {
  1: 6,
  2: 13,
  3: 17,
  4: FINAL_MATCHDAY - 2,
};

export type WilayaCupFixturePlan = {
  awayClubId: string | null;
  cupLeg?: 1 | 2;
  cupRound: number;
  cupRoundName: string;
  cupTieNumber: number;
  cupWinnerClubId: string | null;
  homeClubId: string;
  status: CupFixtureStatus;
};

export type ScheduledWilayaCupFixturePlan = WilayaCupFixturePlan & {
  matchday: number;
  scheduledAt: Date | null;
};

export type ClubScheduleItem = {
  clubId: string;
  scheduledAt: Date;
};

export function isAlgeriaCupEligibleDivision(divisionLevel: DivisionLevelCode) {
  return ALGERIA_CUP_ELIGIBLE_DIVISIONS.includes(divisionLevel);
}

export function isRegionalCupEligibleDivision(divisionLevel: DivisionLevelCode) {
  return REGIONAL_CUP_ELIGIBLE_DIVISIONS.includes(divisionLevel);
}

export function isSectorCupEligibleDivision(divisionLevel: DivisionLevelCode) {
  return SECTOR_CUP_ELIGIBLE_DIVISIONS.includes(divisionLevel);
}

export function isWilayaCupEligibleDivision(divisionLevel: DivisionLevelCode) {
  return WILAYA_CUP_ELIGIBLE_DIVISIONS.includes(divisionLevel);
}

export function resolveCupCompetitionForDivision(divisionLevel: DivisionLevelCode): ManagedCupCompetitionType | null {
  if (isAlgeriaCupEligibleDivision(divisionLevel)) return 'ALGERIA_CUP';
  if (isRegionalCupEligibleDivision(divisionLevel)) return 'REGIONAL_CUP';
  if (isSectorCupEligibleDivision(divisionLevel)) return 'SECTOR_CUP';
  if (isWilayaCupEligibleDivision(divisionLevel)) return 'WILAYA_CUP';

  return null;
}

export function isManagedCupCompetition(competitionType: FixtureCompetitionType): competitionType is ManagedCupCompetitionType {
  return (
    competitionType === 'ALGERIA_CUP' ||
    competitionType === 'REGIONAL_CUP' ||
    competitionType === 'SECTOR_CUP' ||
    competitionType === 'WILAYA_CUP'
  );
}

export function usesTwoLeggedCupTies(competitionType: FixtureCompetitionType) {
  return competitionType === 'REGIONAL_CUP' || competitionType === 'SECTOR_CUP' || competitionType === 'WILAYA_CUP';
}

export function isCupFixtureEligibleForDivision(input: {
  competitionType: FixtureCompetitionType;
  divisionLevel: DivisionLevelCode;
}) {
  return resolveCupCompetitionForDivision(input.divisionLevel) === input.competitionType;
}

export function planWilayaCupRound(input: {
  clubIds: string[];
  round: number;
  seed: string;
}): WilayaCupFixturePlan[] {
  const uniqueClubIds = Array.from(new Set(input.clubIds)).filter(Boolean);
  if (uniqueClubIds.length < 2) {
    return [];
  }

  const shuffledClubIds = shuffleDeterministically(uniqueClubIds, input.seed);
  const fixtures: WilayaCupFixturePlan[] = [];
  const hasBye = shuffledClubIds.length % 2 === 1 && shuffledClubIds.length > 2;

  if (hasBye) {
    const byeClubId = shuffledClubIds.shift();
    if (byeClubId) {
      fixtures.push({
        awayClubId: null,
        cupRound: input.round,
        cupRoundName: getWilayaCupRoundName(input.round),
        cupTieNumber: 1,
        cupWinnerClubId: byeClubId,
        homeClubId: byeClubId,
        status: 'PLAYED',
      });
    }
  }

  for (let index = 0; index < shuffledClubIds.length; index += 2) {
    const homeClubId = shuffledClubIds[index];
    const awayClubId = shuffledClubIds[index + 1];
    if (!homeClubId || !awayClubId) {
      continue;
    }

    fixtures.push({
      awayClubId,
      cupRound: input.round,
      cupRoundName: getWilayaCupRoundName(input.round),
      cupTieNumber: fixtures.length + 1,
      cupWinnerClubId: null,
      homeClubId,
      status: 'SCHEDULED',
    });
  }

  return fixtures;
}

export function assignWilayaCupKickoffTimes(input: {
  existingClubSchedules: ClubScheduleItem[];
  fixtures: WilayaCupFixturePlan[];
  roundBaseDate: Date;
}): ScheduledWilayaCupFixturePlan[] {
  const schedulesByClubId = buildSchedulesByClub(input.existingClubSchedules);

  return input.fixtures.map((fixture) => {
    const roundBaseDate = getFixtureLegBaseDate(input.roundBaseDate, fixture.cupLeg);
    const scheduledAt = fixture.awayClubId
      ? chooseCupKickoff(roundBaseDate, [fixture.homeClubId, fixture.awayClubId], schedulesByClubId)
      : null;

    if (scheduledAt) {
      addClubSchedule(schedulesByClubId, fixture.homeClubId, scheduledAt);
      if (fixture.awayClubId) {
        addClubSchedule(schedulesByClubId, fixture.awayClubId, scheduledAt);
      }
    }

    return {
      ...fixture,
      matchday: getCupFixtureMatchday(fixture.cupRound, fixture.cupLeg),
      scheduledAt,
    };
  });
}

export async function ensureWilayaCupSchedule(
  tx: TransactionClient,
  input: {
    clubIds: string[];
    divisionId: string;
    divisionLevel: DivisionLevelCode;
    seasonId: string;
    seasonStartsAt: Date;
  },
) {
  const competitionType = resolveCupCompetitionForDivision(input.divisionLevel);
  if (!competitionType || input.clubIds.length < 2) {
    return 0;
  }

  await normalizeLegacyLocalCupFixtures(tx, {
    competitionType,
    divisionId: input.divisionId,
    seasonId: input.seasonId,
  });

  const existingCupFixtures = await tx.fixture.findMany({
    select: {
      awayClubId: true,
      cupRound: true,
      cupTieNumber: true,
      homeClubId: true,
      match: {
        select: {
          id: true,
        },
      },
      status: true,
    },
    where: {
      competitionType,
      divisionId: input.divisionId,
      seasonId: input.seasonId,
    },
  });
  if (existingCupFixtures.length > 0) {
    if (shouldRebuildScheduledTwoLeggedCup(existingCupFixtures, competitionType)) {
      await tx.fixture.deleteMany({
        where: {
          competitionType,
          divisionId: input.divisionId,
          seasonId: input.seasonId,
        },
      });
    } else {
      return 0;
    }
  }

  const cupFixturesAfterRepair = await tx.fixture.count({
    where: {
      competitionType,
      divisionId: input.divisionId,
      seasonId: input.seasonId,
    },
  });
  if (cupFixturesAfterRepair > 0) {
    return 0;
  }

  return createWilayaCupRoundFixtures(tx, {
    clubIds: input.clubIds,
    competitionType,
    divisionId: input.divisionId,
    round: 1,
    seasonId: input.seasonId,
    seasonStartsAt: input.seasonStartsAt,
  });
}

async function normalizeLegacyLocalCupFixtures(
  tx: TransactionClient,
  input: {
    competitionType: ManagedCupCompetitionType;
    divisionId: string;
    seasonId: string;
  },
) {
  if (input.competitionType !== 'SECTOR_CUP' && input.competitionType !== 'WILAYA_CUP') {
    return;
  }

  const existingTargetFixtures = await tx.fixture.count({
    where: {
      competitionType: input.competitionType,
      divisionId: input.divisionId,
      seasonId: input.seasonId,
    },
  });
  if (existingTargetFixtures > 0) {
    return;
  }

  await tx.fixture.updateMany({
    data: {
      competitionType: input.competitionType,
    },
    where: {
      competitionType: 'REGIONAL_CUP',
      divisionId: input.divisionId,
      seasonId: input.seasonId,
    },
  });
}

export function shouldRebuildScheduledTwoLeggedCup(
  fixtures: Array<{
    awayClubId: string | null;
    cupRound: number | null;
    cupTieNumber: number | null;
    homeClubId: string | null;
    match: { id: string } | null;
    status: string;
  }>,
  competitionType: ManagedCupCompetitionType,
) {
  if (!usesTwoLeggedCupTies(competitionType)) {
    return false;
  }
  if (!fixtures.every((fixture) => fixture.status === 'SCHEDULED' && !fixture.match)) {
    return false;
  }

  const fixturesByTie = new Map<string, Array<{
    awayClubId: string | null;
    cupRound: number | null;
    cupTieNumber: number | null;
    homeClubId: string | null;
  }>>();
  for (const fixture of fixtures) {
    if (!fixture.awayClubId || !fixture.homeClubId || !fixture.cupRound || !fixture.cupTieNumber) {
      continue;
    }
    const key = `${fixture.cupRound}:${fixture.cupTieNumber}`;
    fixturesByTie.set(key, [...(fixturesByTie.get(key) ?? []), fixture]);
  }

  if (Array.from(fixturesByTie.values()).some((tieFixtures) => tieFixtures.length !== 2)) {
    return true;
  }

  const clubTieKeysByRound = new Map<string, Set<string>>();
  for (const [tieKey, tieFixtures] of fixturesByTie) {
    const firstLeg = tieFixtures[0];
    const secondLeg = tieFixtures[1];
    if (
      !firstLeg?.homeClubId ||
      !firstLeg.awayClubId ||
      !secondLeg?.homeClubId ||
      !secondLeg.awayClubId ||
      firstLeg.homeClubId !== secondLeg.awayClubId ||
      firstLeg.awayClubId !== secondLeg.homeClubId
    ) {
      return true;
    }

    const round = String(firstLeg.cupRound);
    for (const clubId of [firstLeg.homeClubId, firstLeg.awayClubId]) {
      const participantKey = `${round}:${clubId}`;
      const clubTieKeys = clubTieKeysByRound.get(participantKey) ?? new Set<string>();
      clubTieKeys.add(tieKey);
      clubTieKeysByRound.set(participantKey, clubTieKeys);
    }
  }

  return Array.from(clubTieKeysByRound.values()).some((tieKeys) => tieKeys.size > 1);
}

export async function advanceWilayaCupAfterFixture(
  tx: TransactionClient,
  input: {
    fixtureId: string;
  },
) {
  const fixture = await tx.fixture.findUnique({
    select: {
      competitionType: true,
      cupRound: true,
      divisionId: true,
      seasonId: true,
    },
    where: {
      id: input.fixtureId,
    },
  });

  if (!fixture || !isManagedCupCompetition(fixture.competitionType) || !fixture.cupRound) {
    return;
  }

  const roundFixtures = await tx.fixture.findMany({
    include: {
      match: true,
    },
    orderBy: [
      {
        cupTieNumber: 'asc',
      },
      {
        createdAt: 'asc',
      },
    ],
    where: {
      competitionType: fixture.competitionType,
      cupRound: fixture.cupRound,
      divisionId: fixture.divisionId,
      seasonId: fixture.seasonId,
    },
  });

  if (!roundFixtures.every((roundFixture) => roundFixture.status === 'PLAYED')) {
    return;
  }

  const winnerEntries = resolveRoundWinnerEntries(roundFixtures, fixture.competitionType);
  if (winnerEntries.length === 0) {
    return;
  }

  for (const entry of winnerEntries) {
    await tx.fixture.updateMany({
      data: {
        cupWinnerClubId: entry.winnerClubId,
      },
      where: {
        competitionType: fixture.competitionType,
        cupRound: fixture.cupRound,
        cupTieNumber: entry.cupTieNumber,
        divisionId: fixture.divisionId,
        seasonId: fixture.seasonId,
      },
    });
  }

  if (fixture.cupRound >= WILAYA_CUP_FINAL_ROUND) {
    await awardWilayaCupFinalRewards(tx, roundFixtures[0], winnerEntries[0]?.winnerClubId ?? null);
    return;
  }

  const nextRound = fixture.cupRound + 1;
  const nextRoundExists = await tx.fixture.count({
    where: {
      competitionType: fixture.competitionType,
      cupRound: nextRound,
      divisionId: fixture.divisionId,
      seasonId: fixture.seasonId,
    },
  });
  if (nextRoundExists > 0) {
    return;
  }

  const winners = winnerEntries.map((entry) => entry.winnerClubId);
  const season = await tx.season.findUnique({
    select: {
      startsAt: true,
    },
    where: {
      id: fixture.seasonId,
    },
  });
  if (!season || winners.length < 2) {
    return;
  }

  await createWilayaCupRoundFixtures(tx, {
    clubIds: winners,
    competitionType: fixture.competitionType,
    divisionId: fixture.divisionId,
    round: nextRound,
    seasonId: fixture.seasonId,
    seasonStartsAt: season.startsAt,
  });
}

export function resolveCupWinner(input: {
  awayClubId: string;
  awayScore: number;
  fixtureId: string;
  homeClubId: string;
  homeScore: number;
}) {
  if (input.homeScore > input.awayScore) return input.homeClubId;
  if (input.awayScore > input.homeScore) return input.awayClubId;

  return hashString(`${input.fixtureId}:penalties`) % 2 === 0 ? input.homeClubId : input.awayClubId;
}

export function toCompetitionFinanceType(competitionType: FixtureCompetitionType) {
  if (competitionType === 'ALGERIA_CUP') return 'ALGERIA_CUP';
  if (competitionType === 'REGIONAL_CUP') return 'REGIONAL_CUP';
  if (competitionType === 'SECTOR_CUP') return 'SECTOR_CUP';
  if (competitionType === 'WILAYA_CUP') return 'WILAYA_CUP';
  return 'CHAMPIONSHIP';
}

function toRewardCupCompetition(competitionType: FixtureCompetitionType): RewardCupCompetitionType | null {
  if (
    competitionType === 'ALGERIA_CUP' ||
    competitionType === 'REGIONAL_CUP' ||
    competitionType === 'SECTOR_CUP' ||
    competitionType === 'WILAYA_CUP'
  ) {
    return competitionType;
  }

  return null;
}

async function createWilayaCupRoundFixtures(
  tx: TransactionClient,
  input: {
    clubIds: string[];
    competitionType: ManagedCupCompetitionType;
    divisionId: string;
    round: number;
    seasonId: string;
    seasonStartsAt: Date;
  },
) {
  const plannedTies = planWilayaCupRound({
    clubIds: input.clubIds,
    round: input.round,
    seed: buildWilayaCupSeed(input.seasonId, input.divisionId, input.competitionType, input.round),
  });
  const plannedFixtures = expandCupTiesForCompetition(plannedTies, input.competitionType);
  if (plannedFixtures.length === 0) {
    return 0;
  }

  const scheduledFixtures = assignWilayaCupKickoffTimes({
    existingClubSchedules: await readExistingClubSchedules(tx, input.divisionId, input.seasonId),
    fixtures: plannedFixtures,
    roundBaseDate: getWilayaCupRoundBaseDate(input.round, input.seasonStartsAt),
  });

  await tx.fixture.createMany({
    data: scheduledFixtures.map((fixture) => ({
      awayClubId: fixture.awayClubId,
      competitionType: input.competitionType,
      cupRound: fixture.cupRound,
      cupRoundName: fixture.cupRoundName,
      cupTieNumber: fixture.cupTieNumber,
      cupWinnerClubId: fixture.cupWinnerClubId,
      divisionId: input.divisionId,
      homeClubId: fixture.homeClubId,
      matchday: fixture.matchday,
      scheduledAt: fixture.scheduledAt,
      seasonId: input.seasonId,
      status: fixture.status,
    })),
  });

  return scheduledFixtures.length;
}

async function readExistingClubSchedules(
  tx: TransactionClient,
  divisionId: string,
  seasonId: string,
): Promise<ClubScheduleItem[]> {
  const fixtures = await tx.fixture.findMany({
    select: {
      awayClubId: true,
      homeClubId: true,
      scheduledAt: true,
    },
    where: {
      divisionId,
      seasonId,
      scheduledAt: {
        not: null,
      },
    },
  });

  return fixtures.flatMap((fixture) => {
    if (!fixture.scheduledAt) {
      return [];
    }

    return [
      fixture.homeClubId ? { clubId: fixture.homeClubId, scheduledAt: fixture.scheduledAt } : null,
      fixture.awayClubId ? { clubId: fixture.awayClubId, scheduledAt: fixture.scheduledAt } : null,
    ].filter((item): item is ClubScheduleItem => Boolean(item));
  });
}

async function awardWilayaCupFinalRewards(
  tx: TransactionClient,
  finalFixture: CupRoundFixture | undefined,
  winnerClubId: string | null = null,
) {
  const cupWinnerClubId = winnerClubId ?? finalFixture?.cupWinnerClubId ?? null;
  if (!finalFixture?.homeClubId || !finalFixture.awayClubId || !cupWinnerClubId) {
    return;
  }

  const rewardCompetition = toRewardCupCompetition(finalFixture.competitionType);
  if (!rewardCompetition) {
    return;
  }

  await recordCupWinnerTrophy(tx, {
    competitionType: rewardCompetition,
    finalFixture,
    winnerClubId: cupWinnerClubId,
  });

  const existingRewards = await tx.financeTransaction.count({
    where: {
      fixtureId: finalFixture.id,
      type: 'CUP_REWARD',
    },
  });
  if (existingRewards > 0) {
    return;
  }

  const runnerUpClubId = cupWinnerClubId === finalFixture.homeClubId
    ? finalFixture.awayClubId
    : finalFixture.homeClubId;
  const semiFinalLosers = await readRoundLosers(tx, {
    competitionType: rewardCompetition,
    divisionId: finalFixture.divisionId,
    round: WILAYA_CUP_FINAL_ROUND - 1,
    seasonId: finalFixture.seasonId,
  });
  const transactions = [
      ...buildCupRewardTransactions({
      clubId: cupWinnerClubId,
      competition: rewardCompetition,
      result: 'WINNER',
    }),
    ...buildCupRewardTransactions({
      clubId: runnerUpClubId,
      competition: rewardCompetition,
      result: 'RUNNER_UP',
    }),
    ...semiFinalLosers.flatMap((clubId) =>
      buildCupRewardTransactions({
        clubId,
        competition: rewardCompetition,
        result: 'SEMI_FINALIST',
      }),
    ),
  ];

  for (const transaction of transactions) {
    await createFinanceTransaction(tx, {
      ...transaction,
      fixtureId: finalFixture.id,
      seasonId: finalFixture.seasonId,
    });
    await tx.club.update({
      data: {
        budgetMinor: {
          increment: transaction.amountMinor,
        },
      },
      where: {
        id: transaction.clubId,
      },
    });
  }
}

async function recordCupWinnerTrophy(
  tx: TransactionClient,
  input: {
    competitionType: RewardCupCompetitionType;
    finalFixture: CupRoundFixture;
    winnerClubId: string;
  },
) {
  const trophyContext = input.competitionType === 'SECTOR_CUP'
    ? await readCupTrophyContext(tx, input.finalFixture.divisionId, input.winnerClubId)
    : null;

  await recordClubTrophy(tx, {
    clubId: input.winnerClubId,
    seasonId: input.finalFixture.seasonId,
    type: resolveCupTrophyType(input.competitionType, trophyContext),
    wonAt: input.finalFixture.match?.playedAt ?? new Date(),
  });
}

async function readCupTrophyContext(
  tx: TransactionClient,
  divisionId: string,
  winnerClubId: string,
): Promise<TrophyCupContext> {
  const [club, division] = await Promise.all([
    tx.club.findUnique({
      select: {
        region: {
          select: {
            name: true,
            sector: true,
          },
        },
        sector: true,
        wilaya: true,
        wilayaGeo: {
          select: {
            name: true,
            region: {
              select: {
                name: true,
                sector: true,
              },
            },
            sector: true,
          },
        },
      },
      where: {
        id: winnerClubId,
      },
    }),
    tx.division.findUnique({
      select: {
        region: {
          select: {
            name: true,
            sector: true,
          },
        },
        sector: true,
        wilaya: {
          select: {
            name: true,
            region: {
              select: {
                name: true,
                sector: true,
              },
            },
            sector: true,
          },
        },
      },
      where: {
        id: divisionId,
      },
    }),
  ]);

  return {
    regionName: club?.wilayaGeo?.region?.name
      ?? club?.region?.name
      ?? division?.wilaya?.region?.name
      ?? division?.region?.name
      ?? null,
    sector: club?.wilayaGeo?.sector
      ?? club?.sector
      ?? club?.wilayaGeo?.region?.sector
      ?? club?.region?.sector
      ?? division?.wilaya?.sector
      ?? division?.sector
      ?? division?.wilaya?.region?.sector
      ?? division?.region?.sector
      ?? null,
    wilayaName: club?.wilayaGeo?.name
      ?? club?.wilaya
      ?? division?.wilaya?.name
      ?? null,
  };
}

async function readRoundLosers(
  tx: TransactionClient,
  input: {
    competitionType: RewardCupCompetitionType;
    divisionId: string;
    round: number;
    seasonId: string;
  },
) {
  const fixtures = await tx.fixture.findMany({
    select: {
      awayClubId: true,
      cupTieNumber: true,
      cupWinnerClubId: true,
      homeClubId: true,
    },
    where: {
      competitionType: input.competitionType,
      cupRound: input.round,
      divisionId: input.divisionId,
      seasonId: input.seasonId,
      status: 'PLAYED',
    },
  });

  const losers: string[] = [];
  const resolvedTieNumbers = new Set<number>();

  for (const fixture of fixtures) {
    if (!fixture.homeClubId || !fixture.awayClubId || !fixture.cupWinnerClubId) {
      continue;
    }
    const tieNumber = fixture.cupTieNumber ?? 0;
    if (resolvedTieNumbers.has(tieNumber)) {
      continue;
    }
    resolvedTieNumbers.add(tieNumber);
    losers.push(fixture.cupWinnerClubId === fixture.homeClubId ? fixture.awayClubId : fixture.homeClubId);
  }

  return losers;
}

function getWilayaCupRoundBaseDate(round: number, seasonStartsAt: Date) {
  const finalLeagueDate = getScheduledAtForSeasonFixture(FINAL_MATCHDAY, 0, seasonStartsAt);
  const finalDate = new Date(finalLeagueDate.getTime() - (2 * DAY_MS));

  return new Date(finalDate.getTime() - ((WILAYA_CUP_FINAL_ROUND - round) * 7 * DAY_MS));
}

function getFixtureLegBaseDate(roundBaseDate: Date, cupLeg: 1 | 2 | undefined) {
  if (cupLeg !== 2) {
    return roundBaseDate;
  }

  return new Date(roundBaseDate.getTime() + (2 * DAY_MS));
}

function getCupFixtureMatchday(round: number, cupLeg: 1 | 2 | undefined) {
  const baseMatchday = WILAYA_CUP_MATCHDAYS[round] ?? WILAYA_CUP_MATCHDAYS[WILAYA_CUP_FINAL_ROUND];

  return cupLeg === 2 ? baseMatchday + 1 : baseMatchday;
}

function expandCupTiesForCompetition(
  plannedTies: WilayaCupFixturePlan[],
  competitionType: ManagedCupCompetitionType,
): WilayaCupFixturePlan[] {
  if (!usesTwoLeggedCupTies(competitionType)) {
    return plannedTies;
  }

  return plannedTies.flatMap((tie) => {
    if (!tie.awayClubId) {
      return [tie];
    }

    return [
      {
        ...tie,
        cupLeg: 1,
        cupRoundName: `${tie.cupRoundName} aller`,
      },
      {
        ...tie,
        awayClubId: tie.homeClubId,
        cupLeg: 2,
        cupRoundName: `${tie.cupRoundName} retour`,
        cupWinnerClubId: null,
        homeClubId: tie.awayClubId,
        status: 'SCHEDULED',
      },
    ];
  });
}

function resolveRoundWinnerEntries(
  roundFixtures: CupRoundFixture[],
  competitionType: ManagedCupCompetitionType,
) {
  return usesTwoLeggedCupTies(competitionType)
    ? resolveTwoLeggedRoundWinners(roundFixtures)
    : resolveSingleLegRoundWinners(roundFixtures);
}

function resolveSingleLegRoundWinners(roundFixtures: CupRoundFixture[]) {
  const winners: Array<{ cupTieNumber: number; winnerClubId: string }> = [];

  for (const fixture of roundFixtures) {
    const winnerClubId = fixture.cupWinnerClubId ?? (!fixture.awayClubId ? fixture.homeClubId : null);
    if (!winnerClubId || !fixture.cupTieNumber) {
      return [];
    }
    winners.push({
      cupTieNumber: fixture.cupTieNumber,
      winnerClubId,
    });
  }

  return winners;
}

function resolveTwoLeggedRoundWinners(roundFixtures: CupRoundFixture[]) {
  const fixturesByTieNumber = new Map<number, CupRoundFixture[]>();

  for (const fixture of roundFixtures) {
    if (!fixture.cupTieNumber) {
      return [];
    }
    fixturesByTieNumber.set(fixture.cupTieNumber, [
      ...(fixturesByTieNumber.get(fixture.cupTieNumber) ?? []),
      fixture,
    ]);
  }

  const winners: Array<{ cupTieNumber: number; winnerClubId: string }> = [];
  for (const [cupTieNumber, tieFixtures] of fixturesByTieNumber) {
    const byeFixture = tieFixtures.find((fixture) => !fixture.awayClubId);
    if (byeFixture) {
      const winnerClubId = byeFixture.cupWinnerClubId ?? byeFixture.homeClubId;
      if (!winnerClubId) {
        return [];
      }
      winners.push({ cupTieNumber, winnerClubId });
      continue;
    }

    const firstLeg = tieFixtures[0];
    if (!firstLeg?.homeClubId || !firstLeg.awayClubId || tieFixtures.length < 2) {
      return [];
    }

    const homeClubId = firstLeg.homeClubId;
    const awayClubId = firstLeg.awayClubId;
    let homeClubGoals = 0;
    let awayClubGoals = 0;

    for (const fixture of tieFixtures) {
      if (!fixture.match || fixture.match.homeScore === null || fixture.match.awayScore === null) {
        return [];
      }
      if (fixture.homeClubId === homeClubId) {
        homeClubGoals += fixture.match.homeScore;
        awayClubGoals += fixture.match.awayScore;
      } else {
        homeClubGoals += fixture.match.awayScore;
        awayClubGoals += fixture.match.homeScore;
      }
    }

    winners.push({
      cupTieNumber,
      winnerClubId: homeClubGoals > awayClubGoals
        ? homeClubId
        : awayClubGoals > homeClubGoals
          ? awayClubId
          : resolveTieByPenalties(homeClubId, awayClubId, firstLeg),
    });
  }

  return winners;
}

function resolveTieByPenalties(homeClubId: string, awayClubId: string, fixture: CupRoundFixture) {
  return hashString(`${fixture.seasonId}:${fixture.divisionId}:${fixture.competitionType}:${fixture.cupRound}:${fixture.cupTieNumber}:penalties`) % 2 === 0
    ? homeClubId
    : awayClubId;
}

function chooseCupKickoff(
  roundBaseDate: Date,
  clubIds: string[],
  schedulesByClubId: Map<string, Date[]>,
) {
  const candidateOffsets = [0, -5, 5, -6, 6, -7, 7, -8, 8, -9, 9, -10, 10, -11, 11, -12, 12];

  for (const offset of candidateOffsets) {
    const candidate = new Date(roundBaseDate.getTime() + (offset * HOUR_MS));
    if (
      isAllowedCupKickoff(candidate) &&
      !clubIds.some((clubId) => hasClubScheduleConflict(schedulesByClubId.get(clubId) ?? [], candidate))
    ) {
      return candidate;
    }
  }

  for (const dayOffset of [0, 1, -1]) {
    for (let localHour = 14; localHour <= 23; localHour += 1) {
      const candidate = buildLocalCupKickoff(roundBaseDate, localHour, dayOffset);
      if (!clubIds.some((clubId) => hasClubScheduleConflict(schedulesByClubId.get(clubId) ?? [], candidate))) {
        return candidate;
      }
    }
  }

  return buildLocalCupKickoff(roundBaseDate, 23, 0);
}

function isAllowedCupKickoff(candidate: Date) {
  const localMinutes = ((candidate.getUTCHours() + ALGERIA_UTC_OFFSET_HOURS) * 60) + candidate.getUTCMinutes();

  return localMinutes >= CUP_KICKOFF_MIN_LOCAL_MINUTES && localMinutes <= CUP_KICKOFF_MAX_LOCAL_MINUTES;
}

function buildLocalCupKickoff(referenceDate: Date, localHour: number, dayOffset: number) {
  const candidate = new Date(referenceDate);
  candidate.setUTCDate(referenceDate.getUTCDate() + dayOffset);
  candidate.setUTCHours(localHour - ALGERIA_UTC_OFFSET_HOURS, 0, 0, 0);

  return candidate;
}

function hasClubScheduleConflict(existingDates: Date[], candidate: Date) {
  return existingDates.some((existingDate) =>
    Math.abs(existingDate.getTime() - candidate.getTime()) < MINIMUM_CLUB_MATCH_GAP_MS,
  );
}

function buildSchedulesByClub(items: ClubScheduleItem[]) {
  const schedulesByClubId = new Map<string, Date[]>();
  for (const item of items) {
    addClubSchedule(schedulesByClubId, item.clubId, item.scheduledAt);
  }

  return schedulesByClubId;
}

function addClubSchedule(schedulesByClubId: Map<string, Date[]>, clubId: string, scheduledAt: Date) {
  schedulesByClubId.set(clubId, [...(schedulesByClubId.get(clubId) ?? []), scheduledAt]);
}

function getWilayaCupRoundName(round: number) {
  return WILAYA_CUP_ROUND_NAMES[round] ?? `Tour ${round}`;
}

function buildWilayaCupSeed(
  seasonId: string,
  divisionId: string,
  competitionType: ManagedCupCompetitionType,
  round: number,
) {
  return `${seasonId}:${divisionId}:${competitionType.toLowerCase()}:${round}`;
}

function shuffleDeterministically(clubIds: string[], seed: string) {
  return clubIds
    .map((clubId) => ({
      clubId,
      weight: hashString(`${seed}:${clubId}`),
    }))
    .sort((left, right) => left.weight - right.weight || left.clubId.localeCompare(right.clubId))
    .map((item) => item.clubId);
}

function hashString(input: string) {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}
