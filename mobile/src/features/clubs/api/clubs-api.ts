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

const clubVisualAssetSchema = z.object({
  accent: z.string().optional().default('#8DFF1A'),
  id: z.string(),
  name: z.string(),
  primary: z.string().optional().default('#07121F'),
  thumbnailUrl: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
});

const clubResolvedAssetsSchema = z.object({
  awayKit: clubVisualAssetSchema.nullable().optional(),
  crest: clubVisualAssetSchema.nullable().optional(),
  homeKit: clubVisualAssetSchema.nullable().optional(),
});

export const clubSchema = z.object({
  assets: clubResolvedAssetsSchema.optional(),
  awayKitId: z.string(),
  awayKitUrl: z.string().nullable().optional(),
  budgetMinor: z.number().optional(),
  city: z.string(),
  crestId: z.string(),
  crestUrl: z.string().nullable().optional(),
  divisionName: z.string().nullable().optional(),
  economySummary: economySummarySchema.optional(),
  foundedAt: z.string().nullable().optional(),
  homeKitId: z.string(),
  homeKitUrl: z.string().nullable().optional(),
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

const clubProfileStatsSchema = z.object({
  championshipMatches: z.number(),
  cleanSheets: z.number(),
  cupMatches: z.number(),
  drawn: z.number(),
  form: z.array(z.enum(['D', 'N', 'V'])).optional().default([]),
  friendlyMatches: z.number(),
  goalDifference: z.number(),
  goalsAgainst: z.number(),
  goalsFor: z.number(),
  lost: z.number(),
  matches: z.number(),
  redCards: z.number(),
  won: z.number(),
  yellowCards: z.number(),
});

const clubProfileStandingSchema = z.object({
  drawn: z.number(),
  goalDifference: z.number(),
  goalsAgainst: z.number(),
  goalsFor: z.number(),
  lost: z.number(),
  played: z.number(),
  points: z.number(),
  position: z.number().nullable(),
  won: z.number(),
});

const clubProfileRecentMatchSchema = z.object({
  awayClubId: z.string().nullable(),
  awayClubName: z.string(),
  awayScore: z.number(),
  competitionType: z.string(),
  homeClubId: z.string().nullable(),
  homeClubName: z.string(),
  homeScore: z.number(),
  id: z.string(),
  isHome: z.boolean(),
  matchday: z.number(),
  opponentName: z.string(),
  playedAt: z.string().nullable(),
  result: z.enum(['D', 'N', 'V']),
  scoreAgainst: z.number(),
  scoreFor: z.number(),
});

const clubProfileTrophiesSchema = z.object({
  recent: z.array(
    z.object({
      detail: z.string(),
      id: z.string(),
      seasonName: z.string(),
      title: z.string(),
      type: z.string(),
      wonAt: z.string(),
    }),
  ),
  totals: z.object({
    all: z.number(),
    championships: z.number(),
    cups: z.number(),
  }),
});

const clubProfileClubSchema = clubSchema.extend({
  divisionId: z.string().nullable().optional().default(null),
  divisionLevel: z.string().nullable().optional().default(null),
  foundedAt: z.string(),
  kind: z.enum(['BOT', 'HUMAN']),
  managerName: z.string().nullable().optional().default(null),
  regionName: z.string().nullable().optional().default(null),
  sector: z.enum(['EST', 'NORD', 'OUEST', 'SUD']).nullable().optional().default(null),
});

export const clubProfileSchema = z.object({
  club: clubProfileClubSchema,
  recentMatches: z.array(clubProfileRecentMatchSchema),
  standing: clubProfileStandingSchema.nullable(),
  stats: clubProfileStatsSchema,
  trophies: clubProfileTrophiesSchema,
});

export const clubProfileResponseSchema = z.object({
  profile: clubProfileSchema,
});

const clubSetupDivisionSchema = z.object({
  code: z.string(),
  name: z.string(),
});

export const clubSetupCatalogSchema = z.object({
  awayKits: z.array(clubVisualAssetSchema).optional().default([]),
  crests: z.array(clubVisualAssetSchema).optional().default([]),
  homeKits: z.array(clubVisualAssetSchema).optional().default([]),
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
export type ClubProfile = z.infer<typeof clubProfileSchema>;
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

export function getClubProfile(clubId: string) {
  return getJson(`/clubs/${clubId}/profile`, clubProfileResponseSchema);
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
