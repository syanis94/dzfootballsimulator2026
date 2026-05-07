import type { Prisma } from '@prisma/client';

import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';
import {
  buildSeasonSettlementTransactions,
  calculateMatchFinanceTransactions,
  defaultMatchBonuses,
  defaultTicketSettings,
  getSponsorPerformanceWinBonusMinor,
  type CompetitionFinanceType,
  type MatchFinanceClubSettings,
} from './finance-engine.js';
import { createFinanceTransaction } from './finance.repository.js';

type TransactionClient = Prisma.TransactionClient;

type MatchFinanceFixture = {
  awayClubId: string;
  homeClubId: string;
  id: string;
  seasonId: string;
};

type SeasonFinanceMovement = {
  clubId: string;
  currentLevel: DivisionLevelCode;
  movement: 'PROMOTED' | 'RELEGATED' | 'STAYED';
  position: number;
};

export async function applyMatchFinanceUpdates(
  tx: TransactionClient,
  input: {
    competition?: CompetitionFinanceType;
    fixture: MatchFinanceFixture;
    score: { away: number; home: number };
  },
) {
  const clubs = await tx.club.findMany({
    include: {
      division: {
        select: {
          level: true,
        },
      },
    },
    where: {
      id: {
        in: [input.fixture.homeClubId, input.fixture.awayClubId],
      },
    },
  });
  const settingsByClub = Object.fromEntries(
    clubs.map((club) => [club.id, toMatchFinanceSettings(club)]),
  );
  const transactions = calculateMatchFinanceTransactions({
    awayClubId: input.fixture.awayClubId,
    competition: input.competition ?? 'CHAMPIONSHIP',
    homeClubId: input.fixture.homeClubId,
    score: input.score,
    settingsByClub,
  });

  for (const transaction of transactions) {
    await createFinanceTransaction(tx, {
      ...transaction,
      fixtureId: input.fixture.id,
      seasonId: input.fixture.seasonId,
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

export async function applySeasonFinanceSettlement(
  tx: TransactionClient,
  input: {
    movements: SeasonFinanceMovement[];
    seasonId: string;
  },
) {
  for (const movement of input.movements) {
    const club = await tx.club.findUnique({
      select: {
        id: true,
        lastSalarySettlementSeasonId: true,
        monthlyRevenueBase: true,
        monthlySalaryBill: true,
        sponsorMonthlyIncomeMinor: true,
        stadiumMaintenanceCostMinor: true,
      },
      where: {
        id: movement.clubId,
      },
    });
    if (!club || club.lastSalarySettlementSeasonId === input.seasonId) {
      continue;
    }

    const transactions = buildSeasonSettlementTransactions({
      clubId: club.id,
      divisionLevel: movement.currentLevel,
      movement: movement.movement,
      position: movement.position,
      seasonBaseRevenueMinor: club.monthlyRevenueBase,
      seasonSalaryDueMinor: club.monthlySalaryBill,
      seasonSponsorIncomeMinor: club.sponsorMonthlyIncomeMinor,
      stadiumMaintenanceDueMinor: club.stadiumMaintenanceCostMinor,
    });
    const net = transactions.reduce((sum, transaction) => sum + transaction.amountMinor, 0);

    for (const transaction of transactions) {
      await createFinanceTransaction(tx, {
        ...transaction,
        seasonId: input.seasonId,
      });
    }
    await tx.club.update({
      data: {
        budgetMinor: {
          increment: net,
        },
        lastSalarySettlementSeasonId: input.seasonId,
      },
      where: {
        id: club.id,
      },
    });
  }
}

function toMatchFinanceSettings(club: Prisma.ClubGetPayload<{
  include: {
    division: {
      select: {
        level: true;
      };
    };
  };
}>): MatchFinanceClubSettings {
  const divisionLevel = (club.division?.level ?? 'WILAYA') as DivisionLevelCode;
  const ticketDefaults = defaultTicketSettings({
    divisionLevel,
    stadiumTicketPriceMinor: club.stadiumTicketPriceMinor,
  });
  const bonusDefaults = defaultMatchBonuses({
    divisionLevel,
  });

  return {
    algeriaCupTicketPriceMinor: club.algeriaCupTicketPriceMinor || ticketDefaults.algeriaCupTicketPriceMinor,
    avgAttendanceRate: club.stadiumAvgAttendanceRate,
    capacity: club.stadiumCapacity,
    championshipTicketPriceMinor: club.championshipTicketPriceMinor || ticketDefaults.championshipTicketPriceMinor,
    concessionRate: club.stadiumConcessionRate,
    drawBonusMinor: club.matchDrawBonusMinor ?? bonusDefaults.drawBonusMinor,
    sponsorPerformanceWinBonusMinor: getSponsorPerformanceWinBonusMinor({
      divisionLevel,
      sponsorTier: club.sponsorTier,
    }),
    sponsorTier: club.sponsorTier,
    wilayaCupTicketPriceMinor: club.wilayaCupTicketPriceMinor || ticketDefaults.wilayaCupTicketPriceMinor,
    winBonusMinor: club.matchWinBonusMinor ?? bonusDefaults.winBonusMinor,
  };
}
