import { z } from 'zod';

import { getJson } from '@/core/network/api-client';

const standingSchema = z.object({
  clubId: z.string(),
  clubName: z.string(),
  drawn: z.number(),
  goalDifference: z.number(),
  goalsAgainst: z.number(),
  goalsFor: z.number(),
  lost: z.number(),
  played: z.number(),
  points: z.number(),
  position: z.number(),
  won: z.number(),
});

const scheduledMatchSchema = z.object({
  awayClubName: z.string(),
  homeClubName: z.string(),
  id: z.string(),
  matchday: z.number(),
});

export const mySeasonSchema = z.object({
  currentMatchday: z.number(),
  division: z.object({
    clubCount: z.number(),
    code: z.string(),
    id: z.string(),
    level: z.enum(['D1', 'D2', 'REGIONAL']),
    name: z.string(),
  }),
  nextMatch: scheduledMatchSchema.nullable(),
  scheduledMatches: z.array(scheduledMatchSchema),
  season: z.object({
    code: z.string(),
    id: z.string(),
    name: z.string(),
  }),
  standings: z.array(standingSchema),
});

export type MySeason = z.infer<typeof mySeasonSchema>;

export function getMySeason() {
  return getJson('/competitions/my-season', mySeasonSchema);
}
