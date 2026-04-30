import { z } from 'zod';

import { getJson, postJson } from '@/core/network/api-client';

export const clubSchema = z.object({
  awayKitId: z.string(),
  city: z.string(),
  crestId: z.string(),
  homeKitId: z.string(),
  id: z.string(),
  name: z.string(),
  stadiumName: z.string(),
  squadAverageOverall: z.number().optional(),
  teamOverall: z.number().optional(),
  ultrasName: z.string(),
  wilaya: z.string(),
});

export const clubResponseSchema = z.object({
  club: clubSchema.nullable(),
});

export type Club = z.infer<typeof clubSchema>;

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

export function createClub(input: CreateClubInput) {
  return postJson('/clubs', clubResponseSchema, input);
}
