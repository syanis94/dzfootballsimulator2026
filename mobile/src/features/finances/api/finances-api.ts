import { z } from 'zod';

import { getJson, postJson } from '@/core/network/api-client';

const financeAccountingSchema = z.object({
  budgetMinor: z.number(),
  ledgerExpenseMinor: z.number(),
  ledgerNetMinor: z.number(),
  ledgerRevenueMinor: z.number(),
  maintenanceMinor: z.number(),
  projectedBaseRevenueMinor: z.number(),
  projectedExpenseBeforeSalaryMinor: z.number(),
  projectedNetAfterSeasonSalaryMinor: z.number(),
  projectedNetBeforeSalaryMinor: z.number(),
  projectedRevenueMinor: z.number(),
  projectedSponsorIncomeMinor: z.number(),
  projectedStadiumIncomeMinor: z.number(),
  seasonSalaryDueMinor: z.number(),
});

const sponsorOfferSchema = z.object({
  contractType: z.enum(['SEASON', 'WEEKLY', 'WIN_BONUS']).optional(),
  description: z.string().optional(),
  expectedWins: z.number().optional(),
  guaranteedIncomeMinor: z.number().optional(),
  id: z.string(),
  name: z.string(),
  payoutLabel: z.string().optional(),
  reputationRequired: z.number(),
  recurringIncomeMinor: z.number().optional(),
  riskLabel: z.string().optional(),
  seasonIncomeMinor: z.number(),
  signingBonusMinor: z.number(),
  tier: z.string(),
  winBonusMinor: z.number().optional(),
});

const ticketSettingsSchema = z.object({
  algeriaCupTicketPriceMinor: z.number(),
  championshipTicketPriceMinor: z.number(),
  wilayaCupTicketPriceMinor: z.number(),
});

const activeCupTicketSchema = z.object({
  key: z.enum(['algeriaCupTicketPriceMinor', 'wilayaCupTicketPriceMinor']),
  label: z.string(),
  priceMinor: z.number(),
});

const matchBonusesSchema = z.object({
  drawBonusMinor: z.number(),
  winBonusMinor: z.number(),
});

const financeTransactionSchema = z.object({
  amountMinor: z.number(),
  clubId: z.string(),
  createdAt: z.string().or(z.date()),
  id: z.string(),
  label: z.string(),
  type: z.string(),
});

const financeMinorRangeSchema = z.object({
  maxMinor: z.number(),
  minMinor: z.number(),
  recommendedMinor: z.number(),
});

const financeGuidanceSchema = z.object({
  matchBonusBounds: z.object({
    draw: financeMinorRangeSchema,
    win: financeMinorRangeSchema,
  }),
  rewards: z.object({
    algeriaCupWinnerMinor: z.number(),
    championMinor: z.number(),
    promotionMinor: z.number(),
    runnerUpMinor: z.number(),
    thirdPlaceMinor: z.number(),
    wilayaCupWinnerMinor: z.number(),
  }),
  ticketBounds: z.object({
    algeriaCup: financeMinorRangeSchema,
    championship: financeMinorRangeSchema,
    wilayaCup: financeMinorRangeSchema,
  }),
  transferPlan: z.object({
    averageTargetPlayerValueMinor: z.number(),
    maxSuggestedSignings: z.number(),
    safeTransferBudgetMinor: z.number(),
    safetyReserveMinor: z.number(),
  }),
});

export const financeOfficeSchema = z.object({
  activeCupTicket: activeCupTicketSchema,
  accounting: financeAccountingSchema,
  club: z.object({
    id: z.string(),
    name: z.string(),
  }),
  guidance: financeGuidanceSchema.optional(),
  matchBonuses: matchBonusesSchema,
  recentTransactions: z.array(financeTransactionSchema),
  sponsors: z.object({
    availableOffers: z.array(sponsorOfferSchema),
    contractExpiresAt: z.string().or(z.date()).nullable().optional(),
    contractLocked: z.boolean().optional(),
    current: sponsorOfferSchema.nullable(),
  }),
  ticketSettings: ticketSettingsSchema,
});

export const financeOfficeResponseSchema = z.object({
  finance: financeOfficeSchema,
});

export type FinanceOffice = z.infer<typeof financeOfficeSchema>;
export type FinanceSponsorOffer = z.infer<typeof sponsorOfferSchema>;
export type FinanceTicketSettings = z.infer<typeof ticketSettingsSchema>;
export type FinanceMatchBonuses = z.infer<typeof matchBonusesSchema>;

export function getMyClubFinance() {
  return getJson('/finances/my-club', financeOfficeResponseSchema);
}

export function chooseFinanceSponsor(sponsorId: string) {
  return postJson('/finances/sponsor', financeOfficeResponseSchema, { sponsorId });
}

export function updateFinanceTicketSettings(input: FinanceTicketSettings) {
  return postJson('/finances/tickets', financeOfficeResponseSchema, input);
}

export function updateFinanceMatchBonuses(input: FinanceMatchBonuses) {
  return postJson('/finances/match-bonuses', financeOfficeResponseSchema, input);
}
