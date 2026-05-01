import { z } from 'zod';

import { postJson } from '@/core/network/api-client';

const teamStatsSchema = z.object({
  fouls: z.number(),
  injuries: z.number(),
  possession: z.number(),
  redCards: z.number(),
  shots: z.number(),
  shotsOnTarget: z.number(),
  xG: z.number(),
  yellowCards: z.number(),
});

const matchEventSchema = z.object({
  clubId: z.string(),
  description: z.string(),
  metadata: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
  minute: z.number(),
  playerId: z.string().optional(),
  relatedPlayerId: z.string().optional(),
  type: z.enum(['GOAL', 'INJURY', 'RED_CARD', 'SHOT', 'YELLOW_CARD']),
});

export const matchSimulationResultSchema = z.object({
  events: z.array(matchEventSchema),
  fixtureId: z.string(),
  matchId: z.string().optional(),
  matchday: z.number(),
  playerRatings: z.array(z.object({
    clubId: z.string(),
    playerId: z.string(),
    rating: z.number(),
  })),
  score: z.object({
    away: z.number(),
    home: z.number(),
  }),
  stats: z.object({
    away: teamStatsSchema,
    home: teamStatsSchema,
  }),
});

export type MatchSimulationResult = z.infer<typeof matchSimulationResultSchema>;

export function simulateNextMatch() {
  return postJson('/matches/simulate-next', matchSimulationResultSchema, {});
}
