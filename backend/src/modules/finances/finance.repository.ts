import type { Prisma, PrismaClient } from '@prisma/client';

import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';
import type { FinanceTransactionType } from './finance-engine.js';
import type { FinanceRepository } from './finance.types.js';

export function createFinanceRepository(prisma: PrismaClient): FinanceRepository {
  return {
    async findClubFinanceByOwnerId(userId) {
      const club = await prisma.club.findFirst({
        include: {
          division: {
            select: {
              level: true,
            },
          },
        },
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      if (!club) {
        return null;
      }

      return {
        algeriaCupTicketPriceMinor: club.algeriaCupTicketPriceMinor,
        budgetMinor: club.budgetMinor,
        championshipTicketPriceMinor: club.championshipTicketPriceMinor,
        divisionLevel: (club.division?.level ?? 'WILAYA') as DivisionLevelCode,
        id: club.id,
        lastSalarySettlementSeasonId: club.lastSalarySettlementSeasonId,
        matchDrawBonusMinor: club.matchDrawBonusMinor,
        matchWinBonusMinor: club.matchWinBonusMinor,
        monthlyRevenueBase: club.monthlyRevenueBase,
        monthlySalaryBill: club.monthlySalaryBill,
        name: club.name,
        reputation: club.reputation,
        sponsorExpiresAt: club.sponsorExpiresAt,
        sponsorMonthlyIncomeMinor: club.sponsorMonthlyIncomeMinor,
        sponsorTier: club.sponsorTier,
        stadiumAvgAttendanceRate: club.stadiumAvgAttendanceRate,
        stadiumCapacity: club.stadiumCapacity,
        stadiumConcessionRate: club.stadiumConcessionRate,
        stadiumMaintenanceCostMinor: club.stadiumMaintenanceCostMinor,
        stadiumTicketPriceMinor: club.stadiumTicketPriceMinor,
        wilayaCupTicketPriceMinor: club.wilayaCupTicketPriceMinor,
      };
    },
    async listRecentTransactions(clubId) {
      const transactions = await prisma.financeTransaction.findMany({
        orderBy: {
          createdAt: 'desc',
        },
        take: 30,
        where: {
          clubId,
        },
      });

      return transactions.map((transaction) => ({
        amountMinor: transaction.amountMinor,
        clubId: transaction.clubId,
        createdAt: transaction.createdAt,
        id: transaction.id,
        label: transaction.label,
        metadata: typeof transaction.metadata === 'object' && transaction.metadata !== null
          ? transaction.metadata as Record<string, unknown>
          : undefined,
        type: transaction.type as FinanceTransactionType,
      }));
    },
    async recordTransaction(input) {
      await prisma.$transaction(async (tx) => {
        await createFinanceTransaction(tx, input);
        await tx.club.update({
          data: {
            budgetMinor: {
              increment: input.amountMinor,
            },
          },
          where: {
            id: input.clubId,
          },
        });
      });
    },
    async settleMonthlyMaintenance(input) {
      return prisma.$transaction(async (tx) => {
        const existing = await tx.financeTransaction.findFirst({
          select: {
            id: true,
          },
          where: {
            clubId: input.clubId,
            label: input.label,
            type: input.type,
          },
        });
        if (existing) {
          return false;
        }

        await createFinanceTransaction(tx, {
          ...input,
          metadata: input.metadata as Prisma.InputJsonValue | undefined,
        });
        await tx.club.update({
          data: {
            budgetMinor: {
              increment: input.amountMinor,
            },
          },
          where: {
            id: input.clubId,
          },
        });

        return true;
      });
    },
    async updateMatchBonuses(clubId, input) {
      await prisma.club.update({
        data: {
          matchDrawBonusMinor: input.drawBonusMinor,
          matchWinBonusMinor: input.winBonusMinor,
        },
        where: {
          id: clubId,
        },
      });
    },
    async updateSponsor(clubId, input) {
      await prisma.club.update({
        data: {
          sponsorMonthlyIncomeMinor: input.sponsorMonthlyIncomeMinor,
          sponsorExpiresAt: input.sponsorExpiresAt,
          sponsorTier: input.sponsorTier,
        },
        where: {
          id: clubId,
        },
      });
    },
    async updateTicketSettings(clubId, input) {
      await prisma.club.update({
        data: {
          algeriaCupTicketPriceMinor: input.algeriaCupTicketPriceMinor,
          championshipTicketPriceMinor: input.championshipTicketPriceMinor,
          wilayaCupTicketPriceMinor: input.wilayaCupTicketPriceMinor,
        },
        where: {
          id: clubId,
        },
      });
    },
  };
}

export async function createFinanceTransaction(
  tx: Prisma.TransactionClient,
  input: {
    amountMinor: number;
    clubId: string;
    fixtureId?: string | null;
    label: string;
    metadata?: Prisma.InputJsonValue;
    seasonId?: string | null;
    type: string;
  },
) {
  await tx.financeTransaction.create({
    data: {
      amountMinor: input.amountMinor,
      clubId: input.clubId,
      fixtureId: input.fixtureId ?? null,
      label: input.label,
      metadata: input.metadata,
      seasonId: input.seasonId ?? null,
      type: input.type,
    },
  });
}
