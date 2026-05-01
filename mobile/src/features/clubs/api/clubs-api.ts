import { z } from 'zod';

import { getJson, postJson } from '@/core/network/api-client';

export const clubSchema = z.object({
  awayKitId: z.string(),
  city: z.string(),
  crestId: z.string(),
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

export function getMyClub() {
  return getJson('/clubs/me', clubResponseSchema);
}

export function getClubSetupCatalog() {
  return getJson('/football-data/wilayas', clubSetupCatalogSchema);
}

export function createClub(input: CreateClubInput) {
  return postJson('/clubs', clubResponseSchema, input);
}
