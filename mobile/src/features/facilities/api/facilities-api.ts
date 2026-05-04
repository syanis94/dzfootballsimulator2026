import { z } from 'zod';

import { getJson, postJson } from '@/core/network/api-client';

const facilityTypeSchema = z.enum(['STADIUM', 'INFIRMARY', 'TRAINING_CENTER', 'ACADEMY']);
const boostTypeSchema = z.enum(['ATTRIBUTE', 'CARE', 'FATIGUE', 'MORALE']);

const facilitySchema = z.object({
  canUpgrade: z.boolean(),
  category: z.enum(['MEDICAL', 'STADIUM', 'SPORTING', 'YOUTH']),
  description: z.string(),
  effectLabel: z.string(),
  label: z.string(),
  level: z.number(),
  maxLevel: z.number(),
  nextEffectLabel: z.string().nullable(),
  sortOrder: z.number(),
  type: facilityTypeSchema,
  upgradeCostMinor: z.number().nullable(),
});

const boostBalanceSchema = z.object({
  balance: z.number(),
  dailyAmount: z.number(),
  label: z.string(),
  maxPending: z.number().optional(),
  pending: z.number(),
  type: boostTypeSchema,
});

export const facilitiesOfficeSchema = z.object({
  boostBalances: z.array(boostBalanceSchema).optional().default([]),
  budgetMinor: z.number(),
  club: z.object({
    id: z.string(),
    name: z.string(),
  }),
  facilities: z.array(facilitySchema),
  maintenanceMinor: z.number(),
});

export const facilitiesOfficeResponseSchema = z.object({
  facilities: facilitiesOfficeSchema,
});

export type FacilityType = z.infer<typeof facilityTypeSchema>;
export type FacilityBoostType = z.infer<typeof boostTypeSchema>;
export type FacilitiesOffice = z.infer<typeof facilitiesOfficeSchema>;

export function getMyClubFacilities() {
  return getJson('/facilities/my-club', facilitiesOfficeResponseSchema);
}

export function upgradeClubFacility(type: FacilityType) {
  return postJson('/facilities/upgrade', facilitiesOfficeResponseSchema, { type });
}

export function claimGeneratedBoost(type: FacilityBoostType) {
  return postJson('/facilities/boosts/claim', facilitiesOfficeResponseSchema, { type });
}
