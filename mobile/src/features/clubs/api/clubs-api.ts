import { z } from 'zod';

import { getJson, patchJson, postJson } from '@/core/network/api-client';

const economySummarySchema = z.object({
  budgetMinor: z.number(),
  maintenanceMinor: z.number(),
  monthlyIncomeMinor: z.number(),
  monthlyRevenueBase: z.number(),
  monthlySalaryBill: z.number(),
  netBalanceMinor: z.number(),
  payrollPressureCycles: z.number(),
  sponsorIncomeMinor: z.number(),
  sponsorTier: z.string(),
  stadiumCapacity: z.number(),
  stadiumIncomeMinor: z.number(),
  stadiumTicketPriceMinor: z.number(),
  transferPressure: z.number(),
});

export const clubSchema = z.object({
  awayKitId: z.string(),
  budgetMinor: z.number().optional(),
  city: z.string(),
  crestId: z.string(),
  divisionName: z.string().nullable().optional(),
  economySummary: economySummarySchema.optional(),
  foundedAt: z.string().nullable().optional(),
  homeKitId: z.string(),
  id: z.string(),
  name: z.string(),
  needsInterview: z.boolean().optional().default(false),
  stadiumName: z.string(),
  squadAverageOverall: z.number().optional(),
  teamOverall: z.number().optional(),
  ultrasName: z.string(),
  wilaya: z.string(),
});

export const clubResponseSchema = z.object({
  club: clubSchema.nullable(),
});

const clubSetupDivisionSchema = z.object({
  code: z.string(),
  name: z.string(),
});

export const clubSetupCatalogSchema = z.object({
  wilayas: z.array(
    z.object({
      cities: z.array(z.string()),
      code: z.string(),
      division: clubSetupDivisionSchema.nullable(),
      name: z.string(),
      regionName: z.string().nullable().optional().default(null),
      sector: z.enum(['EST', 'NORD', 'OUEST', 'SUD']).nullable().optional().default(null),
    }),
  ),
});

export type Club = z.infer<typeof clubSchema>;
export type ClubSetupCatalog = z.infer<typeof clubSetupCatalogSchema>;
export type ClubSetupWilaya = ClubSetupCatalog['wilayas'][number];

export type CreateClubInput = {
  awayKitId: string;
  city: string;
  crestId: string;
  homeKitId: string;
  name: string;
  stadiumName: string;
  ultrasName: string;
  wilaya: string;
};

export const updateClubInputSchema = z.object({
  awayKitId: z.string().trim().min(1),
  crestId: z.string().trim().min(1),
  homeKitId: z.string().trim().min(1),
  name: z.string().trim().min(2),
  stadiumName: z.string().trim().min(2),
  ultrasName: z.string().trim().min(2),
});

export type UpdateClubInput = z.infer<typeof updateClubInputSchema>;

export function getMyClub() {
  return getJson('/clubs/me', clubResponseSchema);
}

export function getClubSetupCatalog() {
  return getJson('/football-data/wilayas', clubSetupCatalogSchema);
}

export function createClub(input: CreateClubInput) {
  return postJson('/clubs', clubResponseSchema, input);
}

export function updateMyClub(input: UpdateClubInput) {
  return patchJson('/clubs/me', clubResponseSchema, updateClubInputSchema.parse(input));
}
