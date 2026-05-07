import { z } from 'zod';

import { getJson, request } from '@/core/network/api-client';

export const squadPlayerStatusSchema = z.enum([
  'AVAILABLE',
  'INJURED',
  'SUSPENDED',
  'TIRED',
  'RESERVE',
]);

export const squadPlayerPositionSchema = z.enum([
  'GK',
  'RB',
  'CB',
  'LB',
  'RWB',
  'LWB',
  'DM',
  'CM',
  'AM',
  'RM',
  'LM',
  'RW',
  'LW',
  'ST',
]);

export const playerAttributesSchema = z.object({
  agility: z.number(),
  crossing: z.number(),
  decisions: z.number(),
  dribbling: z.number(),
  finishing: z.number(),
  handling: z.number(),
  heading: z.number(),
  leadership: z.number(),
  pace: z.number(),
  passing: z.number(),
  positioning: z.number(),
  reflexes: z.number(),
  setPieces: z.number(),
  stamina: z.number(),
  strength: z.number(),
  tackling: z.number(),
  technique: z.number(),
  vision: z.number(),
  workRate: z.number(),
});

const squadPlayerSchema = z.object({
  adaptationScore: z.number().optional(),
  age: z.number(),
  agePeakBand: z.string().optional(),
  attributes: playerAttributesSchema,
  clubId: z.string(),
  clubName: z.string(),
  contract: z
    .object({
      expiresAt: z.string(),
      releaseClauseMinor: z.number().nullable(),
      salaryMinor: z.number(),
      valueMinor: z.number(),
    })
    .nullable(),
  displayName: z.string(),
  fatigue: z.number(),
  form: z.number().optional(),
  id: z.string(),
  askingPriceMinor: z.number().nullable().optional(),
  isTransferListed: z.boolean().optional(),
  jerseyNumber: z
    .number()
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  morale: z.number(),
  matchesPlayedThisDivisionCycle: z.number().optional(),
  matchesSincePromotion: z.number().nullable().optional(),
  overall: z.number(),
  overallBase: z.number().optional(),
  overallCurrent: z.number().optional(),
  personality: z.string(),
  position: squadPlayerPositionSchema,
  potential: z.number(),
  preferredFoot: z.enum(['LEFT', 'RIGHT', 'BOTH']),
  ratingTrendTags: z.array(z.string()).optional(),
  status: squadPlayerStatusSchema,
  transferListedAt: z.string().nullable().optional(),
});

const mySquadSchema = z.object({
  players: z.array(squadPlayerSchema),
  teamOverall: z.number().optional().default(0),
});

const squadPlayerResponseSchema = z.object({
  player: squadPlayerSchema,
});

const releasePlayerResponseSchema = z.object({
  playerId: z.string(),
});

const playerRolesSchema = z.object({
  captainId: z.string().nullable(),
  clubId: z.string(),
  leftCornerTakerId: z.string().nullable(),
  longFreeKickTakerId: z.string().nullable(),
  penaltyTakerId: z.string().nullable(),
  rightCornerTakerId: z.string().nullable(),
  shortFreeKickTakerId: z.string().nullable(),
});

const playerRolesResponseSchema = z.object({
  roles: playerRolesSchema,
});

export type SquadPlayerStatus = z.infer<typeof squadPlayerStatusSchema>;
export type SquadPlayerPosition = z.infer<typeof squadPlayerPositionSchema>;
export type PlayerAttributes = z.infer<typeof playerAttributesSchema>;
export type SquadPlayer = z.infer<typeof squadPlayerSchema>;
export type MySquad = z.infer<typeof mySquadSchema>;
export type ClubPlayerRoles = z.infer<typeof playerRolesSchema>;
export type UpdatePlayerProfilePayload = {
  displayName: string;
  jerseyNumber: number;
};
export type UpdatePlayerRolesPayload = Partial<Omit<ClubPlayerRoles, 'clubId'>>;
export type ListPlayerForTransferPayload = {
  askingPriceMinor?: number | null;
};

export function getMySquad() {
  return getJson('/squad/me', mySquadSchema);
}

export function updatePlayerProfile(playerId: string, input: UpdatePlayerProfilePayload) {
  return request(`/squad/players/${playerId}`, squadPlayerResponseSchema, {
    body: JSON.stringify(input),
    method: 'PATCH',
  });
}

export function listPlayerForTransfer(playerId: string, input: ListPlayerForTransferPayload) {
  return request(`/squad/players/${playerId}/transfer-listing`, squadPlayerResponseSchema, {
    body: JSON.stringify(input),
    method: 'POST',
  });
}

export function releasePlayerFromSquad(playerId: string) {
  return request(`/squad/players/${playerId}/release`, releasePlayerResponseSchema, {
    body: JSON.stringify({}),
    method: 'POST',
  });
}

export function getMyPlayerRoles() {
  return getJson('/squad/roles/me', playerRolesResponseSchema);
}

export function updateMyPlayerRoles(input: UpdatePlayerRolesPayload) {
  return request('/squad/roles/me', playerRolesResponseSchema, {
    body: JSON.stringify(input),
    method: 'PUT',
  });
}
