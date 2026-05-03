import { prisma } from '../src/database/prisma.js';
import {
  bootstrapClubFinance,
  type ClubFinanceSnapshot,
} from '../src/modules/gameplay/finance-bootstrap-service.js';
import { getDivisionFinanceConfig, type DivisionLevelCode } from '../src/modules/gameplay/gameplay.constants.js';
import { getAgePeakBand } from '../src/modules/gameplay/player-development-service.js';
import { calculateMonthlySalary } from '../src/modules/gameplay/salary-service.js';
import { mapPlayerAttributes } from '../src/modules/squad/player-attributes.js';
import { calculatePlayerOverall } from '../src/modules/squad/player-overall.js';

const defaultContractExpiry = new Date(Date.UTC(2030, 5, 30));

async function main() {
  const result = await prisma.$transaction(async (tx) => {
    const clubs = await tx.club.findMany({
      include: {
        division: true,
        players: {
          include: {
            contract: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
    const freePlayers = await tx.player.findMany({
      include: {
        contract: true,
      },
      where: {
        clubId: null,
      },
    });
    let updatedPlayers = 0;
    let updatedContracts = 0;
    let updatedClubs = 0;

    for (const player of freePlayers) {
      const overall = calculatePlayerOverall(player.position, mapPlayerAttributes(player));
      if (shouldBackfillRating(player)) {
        await tx.player.update({
          data: {
            agePeakBand: getAgePeakBand(player.age),
            overallBase: Math.min(player.potential, overall),
            overallCurrent: Math.min(player.potential, overall),
          },
          where: {
            id: player.id,
          },
        });
        updatedPlayers += 1;
      }
    }

    for (const club of clubs) {
      const divisionLevel = (club.division?.level ?? 'WILAYA') as DivisionLevelCode;
      let monthlySalaryBill = 0;

      for (const player of club.players) {
        const overall = calculatePlayerOverall(player.position, mapPlayerAttributes(player));
        const overallBase = Math.min(player.potential, overall);
        const overallCurrent = shouldBackfillRating(player)
          ? overallBase
          : player.overallCurrent;
        const salaryMinor = calculateMonthlySalary({
          age: player.age,
          divisionLevel,
          form: player.form,
          overallCurrent,
          potential: player.potential,
        });
        const valueMinor = calculatePlayerValueMinor({
          age: player.age,
          overallCurrent,
          potential: player.potential,
        });
        const contract = {
          expiresAt: player.contract?.expiresAt ?? defaultContractExpiry,
          releaseClauseMinor: player.contract?.releaseClauseMinor ?? Math.round(valueMinor * 1.7),
          salaryMinor,
          valueMinor,
        };

        await tx.player.update({
          data: {
            ...(shouldBackfillRating(player)
              ? {
                  agePeakBand: getAgePeakBand(player.age),
                  overallBase,
                  overallCurrent,
                }
              : {
                  agePeakBand: getAgePeakBand(player.age),
                }),
            contract: {
              upsert: {
                create: contract,
                update: contract,
              },
            },
          },
          where: {
            id: player.id,
          },
        });
        monthlySalaryBill += salaryMinor;
        updatedPlayers += 1;
        updatedContracts += 1;
      }

      const bootstrapped = bootstrapClubFinance({
        budgetMinor: club.budgetMinor,
        divisionLevel,
        monthlySalaryBill,
        players: club.players,
        stadiumName: club.stadiumName,
      });
      const existingAwareFinance = preserveExistingFinance(club, bootstrapped, divisionLevel);

      await tx.club.update({
        data: existingAwareFinance,
        where: {
          id: club.id,
        },
      });
      updatedClubs += 1;
    }

    return {
      updatedClubs,
      updatedContracts,
      updatedPlayers,
    };
  }, {
    timeout: 60_000,
  });

  console.info('Finance boost migration completed', result);
}

function shouldBackfillRating(player: {
  matchesPlayedThisDivisionCycle: number;
  overallBase: number;
  overallCurrent: number;
  ratingTrendTags: string[];
}) {
  return (
    player.matchesPlayedThisDivisionCycle === 0 &&
    player.overallBase === 55 &&
    player.overallCurrent === 55 &&
    player.ratingTrendTags.length === 0
  );
}

function preserveExistingFinance(
  club: {
    algeriaCupTicketPriceMinor: number;
    budgetMinor: number;
    championshipTicketPriceMinor: number;
    lastSalarySettlementSeasonId: string | null;
    matchDrawBonusMinor: number;
    matchWinBonusMinor: number;
    monthlyRevenueBase: number;
    payrollPressureCycles: number;
    sponsorMonthlyIncomeMinor: number;
    sponsorTier: string;
    stadiumAvgAttendanceRate: number;
    stadiumCapacity: number;
    stadiumConcessionRate: number;
    stadiumMaintenanceCostMinor: number;
    stadiumTicketPriceMinor: number;
    transferPressure: number;
    wilayaCupTicketPriceMinor: number;
  },
  bootstrapped: ClubFinanceSnapshot,
  divisionLevel: DivisionLevelCode,
): ClubFinanceSnapshot {
  const defaults = getDivisionFinanceConfig(divisionLevel);

  return {
    ...bootstrapped,
    algeriaCupTicketPriceMinor: club.algeriaCupTicketPriceMinor > 0
      ? club.algeriaCupTicketPriceMinor
      : bootstrapped.algeriaCupTicketPriceMinor,
    championshipTicketPriceMinor: club.championshipTicketPriceMinor > 0
      ? club.championshipTicketPriceMinor
      : bootstrapped.championshipTicketPriceMinor,
    lastSalarySettlementSeasonId: club.lastSalarySettlementSeasonId,
    matchDrawBonusMinor: club.matchDrawBonusMinor > 0
      ? club.matchDrawBonusMinor
      : bootstrapped.matchDrawBonusMinor,
    matchWinBonusMinor: club.matchWinBonusMinor > 0
      ? club.matchWinBonusMinor
      : bootstrapped.matchWinBonusMinor,
    monthlyRevenueBase: club.monthlyRevenueBase > 0 ? club.monthlyRevenueBase : defaults.monthlyRevenueBase,
    payrollPressureCycles: club.payrollPressureCycles,
    sponsorMonthlyIncomeMinor: club.sponsorMonthlyIncomeMinor > 0
      ? club.sponsorMonthlyIncomeMinor
      : bootstrapped.sponsorMonthlyIncomeMinor,
    sponsorTier: club.sponsorMonthlyIncomeMinor > 0 ? club.sponsorTier : bootstrapped.sponsorTier,
    stadiumAvgAttendanceRate: club.stadiumAvgAttendanceRate > 0
      ? club.stadiumAvgAttendanceRate
      : bootstrapped.stadiumAvgAttendanceRate,
    stadiumCapacity: club.stadiumCapacity > 0 ? club.stadiumCapacity : bootstrapped.stadiumCapacity,
    stadiumConcessionRate: club.stadiumConcessionRate > 0
      ? club.stadiumConcessionRate
      : bootstrapped.stadiumConcessionRate,
    stadiumMaintenanceCostMinor: club.stadiumMaintenanceCostMinor > 0
      ? club.stadiumMaintenanceCostMinor
      : bootstrapped.stadiumMaintenanceCostMinor,
    stadiumTicketPriceMinor: club.stadiumTicketPriceMinor > 0
      ? club.stadiumTicketPriceMinor
      : bootstrapped.stadiumTicketPriceMinor,
    transferPressure: club.transferPressure,
    wilayaCupTicketPriceMinor: club.wilayaCupTicketPriceMinor > 0
      ? club.wilayaCupTicketPriceMinor
      : bootstrapped.wilayaCupTicketPriceMinor,
  };
}

function calculatePlayerValueMinor(input: {
  age: number;
  overallCurrent: number;
  potential: number;
}) {
  const ageValue = Math.max(0, 36 - input.age) * 350_000;
  const ratingValue = input.overallCurrent * 1_250_000;
  const potentialValue = Math.max(0, input.potential - input.overallCurrent) * 650_000;

  return Math.round((ratingValue + potentialValue + ageValue) / 10) * 10;
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
