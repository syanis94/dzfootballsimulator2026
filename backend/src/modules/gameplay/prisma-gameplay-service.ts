import type { Prisma } from '@prisma/client';

import {
  CLUB_FINANCE_CONSTANTS,
  type DivisionLevelCode,
} from './gameplay.constants.js';
import { calculateClubEconomySummary } from './finance-bootstrap-service.js';
import {
  applyDivisionTransition,
  calculatePlayerMatchDevelopment,
  getAgePeakBand,
  type AgePeakBand,
  type DevelopmentPlayer,
} from './player-development-service.js';
import { calculateMonthlySalary, shouldApplyPayrollPressure } from './salary-service.js';
import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { calculatePlayerOverall } from '../squad/player-overall.js';
import { calculatePlayerValueMinor } from '../squad/player-valuation.js';

type TransactionClient = Prisma.TransactionClient;
type GameplayPlayerRecord = Prisma.PlayerGetPayload<Record<string, never>>;

export type GameplayMatchRating = {
  playerId: string;
  rating: number;
};

export async function applyPostMatchGameplayUpdates(
  tx: TransactionClient,
  input: {
    clubIds: string[];
    competitionType?: string;
    divisionId: string;
    playerRatings: GameplayMatchRating[];
  },
) {
  const isFriendly = input.competitionType === 'FRIENDLY';
  await applyPlayerDevelopment(tx, input.playerRatings, isFriendly);
  await recalculateClubPayrolls(tx, input.clubIds);
}

export async function applyPlayerDevelopment(
  tx: TransactionClient,
  playerRatings: GameplayMatchRating[],
  isFriendly = false,
) {
  if (playerRatings.length === 0) {
    return;
  }

  const ratingByPlayerId = new Map(playerRatings.map((rating) => [rating.playerId, rating]));
  const players = await tx.player.findMany({
    where: {
      id: {
        in: Array.from(ratingByPlayerId.keys()),
      },
    },
  });

  for (const player of players) {
    const rating = ratingByPlayerId.get(player.id);
    if (!rating) {
      continue;
    }

    const development = calculatePlayerMatchDevelopment({
      matchRating: rating.rating,
      minutesPlayed: isFriendly ? 60 : 90, // Friendly = less playing time effect
      player: toDevelopmentPlayer(player),
    });

    // Friendly match adjustments:
    // - Less fatigue (80% of normal)
    // - Slight morale boost (+2) from playing together
    // - Small attribute improvement bonus
    const friendlyMoraleBonus = isFriendly ? 2 : 0;
    const clampedMorale = Math.min(100, Math.max(0, development.player.morale + friendlyMoraleBonus));

    await tx.player.update({
      data: {
        adaptationScore: development.player.adaptationScore,
        agePeakBand: development.player.agePeakBand,
        form: development.player.form,
        matchesPlayedThisDivisionCycle: isFriendly
          ? player.matchesPlayedThisDivisionCycle // Don't count friendly in league stats
          : development.player.matchesPlayedThisDivisionCycle,
        matchesSincePromotion: development.player.matchesSincePromotion,
        morale: clampedMorale,
        overallBase: development.player.overallBase,
        overallCurrent: development.player.overallCurrent,
        ratingTrendTags: development.player.ratingTrendTags,
      },
      where: {
        id: player.id,
      },
    });
  }
}

export async function recalculateClubPayrolls(tx: TransactionClient, clubIds: string[]) {
  const uniqueClubIds = Array.from(new Set(clubIds));

  for (const clubId of uniqueClubIds) {
    const club = await tx.club.findUnique({
      include: {
        division: true,
        players: {
          include: {
            contract: true,
          },
        },
      },
      where: {
        id: clubId,
      },
    });
    if (!club) {
      continue;
    }

    const divisionLevel = (club.division?.level ?? 'WILAYA') as DivisionLevelCode;
    let monthlySalaryBill = 0;

    for (const player of club.players) {
      const salaryMinor = calculateMonthlySalary({
        age: player.age,
        divisionLevel,
        form: player.form,
        overallCurrent: player.overallCurrent,
        potential: player.potential,
      });
      const valueMinor = calculatePlayerValueMinor({
        age: player.age,
        divisionLevel,
        overallCurrent: player.overallCurrent,
        potential: player.potential,
      });

      await tx.playerContract.upsert({
        create: {
          expiresAt: new Date(Date.UTC(2030, 5, 30)),
          playerId: player.id,
          releaseClauseMinor: Math.round(valueMinor * 1.7),
          salaryMinor,
          valueMinor,
        },
        update: {
          salaryMinor,
          valueMinor,
        },
        where: {
          playerId: player.id,
        },
      });
      monthlySalaryBill += salaryMinor;
    }

    const economySummary = calculateClubEconomySummary({
      budgetMinor: club.budgetMinor,
      monthlyRevenueBase: club.monthlyRevenueBase,
      monthlySalaryBill,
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
    });
    const nextBudgetMinor = Math.max(0, club.budgetMinor + economySummary.netBalanceMinor);
    const pressure = shouldApplyPayrollPressure({
      budgetMinor: nextBudgetMinor,
      monthlySalaryBill,
      payrollPressureCycles: club.payrollPressureCycles,
    });
    const transferPressure = pressure.applyMoralePressure
      ? Math.min(100, club.transferPressure + 5)
      : club.transferPressure;

    await tx.club.update({
      data: {
        budgetMinor: nextBudgetMinor,
        monthlySalaryBill,
        payrollPressureCycles: pressure.payrollPressureCycles,
        transferPressure,
      },
      where: {
        id: club.id,
      },
    });

    if (pressure.applyMoralePressure) {
      for (const player of club.players) {
        await tx.player.update({
          data: {
            morale: Math.max(0, player.morale - CLUB_FINANCE_CONSTANTS.pressureMoralePenalty),
            ratingTrendTags: Array.from(new Set([...player.ratingTrendTags, '↓ Morale'])),
          },
          where: {
            id: player.id,
          },
        });
      }
    }
  }
}

export async function applyClubDivisionTransition(
  tx: TransactionClient,
  input: {
    clubId: string;
    newDivisionLevel: DivisionLevelCode;
    oldDivisionLevel: DivisionLevelCode;
  },
) {
  if (input.newDivisionLevel === input.oldDivisionLevel) {
    return;
  }

  const players = await tx.player.findMany({
    where: {
      clubId: input.clubId,
    },
  });

  for (const player of players) {
    const transitioned = applyDivisionTransition(toDevelopmentPlayer(player), {
      newDivisionLevel: input.newDivisionLevel,
      oldDivisionLevel: input.oldDivisionLevel,
    });

    await tx.player.update({
      data: {
        adaptationScore: transitioned.adaptationScore,
        agePeakBand: transitioned.agePeakBand,
        matchesPlayedThisDivisionCycle: 0,
        matchesSincePromotion: transitioned.matchesSincePromotion,
        overallCurrent: transitioned.overallCurrent,
        ratingTrendTags: transitioned.ratingTrendTags,
      },
      where: {
        id: player.id,
      },
    });
  }
}

function toDevelopmentPlayer(player: GameplayPlayerRecord): DevelopmentPlayer {
  const attributes = mapPlayerAttributes(player);
  const attributeOverall = calculatePlayerOverall(player.position, attributes);
  const potential = clampInt(player.potential, 0, 100);
  const overallBase = clampInt(player.overallBase || attributeOverall, 0, potential);

  return {
    adaptationScore: player.adaptationScore,
    age: player.age,
    agePeakBand: toAgePeakBand(player.agePeakBand, player.age),
    fatigue: player.fatigue,
    form: player.form,
    id: player.id,
    matchesPlayedThisDivisionCycle: player.matchesPlayedThisDivisionCycle,
    matchesSincePromotion: player.matchesSincePromotion,
    morale: player.morale,
    overallBase,
    overallCurrent: clampInt(player.overallCurrent || overallBase, 0, potential),
    potential,
    ratingTrendTags: player.ratingTrendTags,
  };
}

function toAgePeakBand(value: string, age: number): AgePeakBand {
  if (value === 'DECLINING' || value === 'DEVELOPING' || value === 'LATE_PRIME' || value === 'PRIME') {
    return value;
  }

  return getAgePeakBand(age);
}

function clampInt(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}
