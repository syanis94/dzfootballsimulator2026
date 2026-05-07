import { z } from 'zod';

import { getJson } from '@/core/network/api-client';

const standingSchema = z.object({
  clubId: z.string(),
  clubName: z.string(),
  crestUrl: z.string().nullable().optional(),
  drawn: z.number(),
  goalDifference: z.number(),
  goalsAgainst: z.number(),
  goalsFor: z.number(),
  isCurrentUserClub: z.boolean().optional().default(false),
  isPromotionZone: z.boolean().optional().default(false),
  isRelegationZone: z.boolean().optional().default(false),
  lost: z.number(),
  played: z.number(),
  points: z.number(),
  position: z.number(),
  won: z.number(),
});

const lineupPlayerSchema = z.object({
  displayName: z.string(),
  id: z.string(),
  jerseyNumber: z.number().nullable().optional().default(null),
  overall: z.number(),
  position: z.string(),
});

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

const matchSummaryEventSchema = z.object({
  clubId: z.string().nullable().optional().default(null),
  description: z.string(),
  minute: z.number(),
  type: z.string(),
});

const substitutionSchema = z.object({
  clubId: z.string().nullable().optional().default(null),
  minute: z.number(),
  playerInName: z.string(),
  playerOutName: z.string(),
});

const scheduledMatchSchema = z.object({
  awayClubId: z.string().optional().default(''),
  awayClubName: z.string(),
  awayCrestUrl: z.string().nullable().optional(),
  awayKitUrl: z.string().nullable().optional(),
  awayManagerName: z.string().nullable().optional().default(null),
  awayScore: z.number().nullable().optional().default(null),
  awayStarters: z.array(lineupPlayerSchema).optional().default([]),
  awayTeamOverall: z.number().optional().default(0),
  competitionType: z.enum(['ALGERIA_CUP', 'CHAMPIONSHIP', 'FRIENDLY', 'REGIONAL_CUP', 'SECTOR_CUP', 'WILAYA_CUP']).optional().default('CHAMPIONSHIP'),
  cupRound: z.number().nullable().optional().default(null),
  cupRoundName: z.string().nullable().optional().default(null),
  homeClubId: z.string().optional().default(''),
  homeClubName: z.string(),
  homeCrestUrl: z.string().nullable().optional(),
  homeKitUrl: z.string().nullable().optional(),
  homeManagerName: z.string().nullable().optional().default(null),
  homeScore: z.number().nullable().optional().default(null),
  homeStarters: z.array(lineupPlayerSchema).optional().default([]),
  homeTeamOverall: z.number().optional().default(0),
  id: z.string(),
  isCurrentUserMatch: z.boolean().optional().default(false),
  matchday: z.number(),
  playedAt: z.string().nullable().optional().default(null),
  scheduledAt: z.string().nullable().optional().default(null),
  stats: z.object({
    away: teamStatsSchema,
    home: teamStatsSchema,
  }).nullable().optional().default(null),
  status: z.enum(['PLAYED', 'POSTPONED', 'SCHEDULED']).optional().default('SCHEDULED'),
  substitutions: z.array(substitutionSchema).optional().default([]),
  summaryEvents: z.array(matchSummaryEventSchema).optional().default([]),
});

export const mySeasonSchema = z.object({
  currentMatchday: z.number(),
  division: z.object({
    clubCount: z.number(),
    code: z.string(),
    id: z.string(),
    level: z.enum(['D1', 'D2', 'NATIONAL1', 'NATIONAL2', 'NATIONAL3', 'REGIONAL', 'SECTOR', 'WILAYA']),
    name: z.string(),
    regionName: z.string().nullable().optional().default(null),
    sector: z.enum(['EST', 'NORD', 'OUEST', 'SUD']).nullable().optional().default(null),
    wilayaName: z.string().nullable().optional().default(null),
  }),
  nextMatch: scheduledMatchSchema.nullable(),
  recentForm: z.array(z.enum(['D', 'N', 'V'])).optional().default([]),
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
