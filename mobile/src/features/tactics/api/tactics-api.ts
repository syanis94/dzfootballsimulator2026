import { z } from 'zod';

import { getJson, request } from '@/core/network/api-client';

export const tacticFormationSchema = z.enum([
  'FOUR_FOUR_TWO',
  'FOUR_THREE_THREE',
  'FOUR_TWO_THREE_ONE',
  'THREE_FIVE_TWO',
  'FIVE_THREE_TWO',
]);

export const tacticPlayerPositionSchema = z.enum([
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

const tacticPlayerAttributesSchema = z.object({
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

const tacticPlayerSchema = z.object({
  age: z.number().optional(),
  attributes: tacticPlayerAttributesSchema.optional(),
  displayName: z.string(),
  fatigue: z.number().optional(),
  id: z.string(),
  jerseyNumber: z
    .number()
    .nullable()
    .optional()
    .transform((value) => value ?? null),
  morale: z.number().optional(),
  overall: z.number().optional(),
  personality: z.string().optional(),
  position: tacticPlayerPositionSchema,
  potential: z.number().optional(),
  preferredFoot: z.enum(['LEFT', 'RIGHT', 'BOTH']).optional(),
  status: z.string().optional(),
});

const tacticSlotSchema = z.object({
  player: tacticPlayerSchema.nullable(),
  playerId: z.string().nullable(),
  position: tacticPlayerPositionSchema,
  slotKey: z.string(),
  sortOrder: z.number(),
  x: z.number(),
  y: z.number(),
});

const tacticInstructionSchema = z.object({
  marking: z.enum(['ZONAL', 'NORMAL', 'TIGHT']),
  passes: z.enum(['SAFE', 'BALANCED', 'RISKY']),
  playerId: z.string(),
  pressing: z.enum(['CONSERVE', 'NORMAL', 'INTENSE']),
  runs: z.enum(['NO', 'BALANCED', 'YES']),
  shooting: z.enum(['RARE', 'NORMAL', 'FREQUENT']),
  support: z.enum(['DEFEND', 'BALANCED', 'ATTACK']),
});

const tacticSchema = z.object({
  club: z.object({
    id: z.string(),
    name: z.string(),
    players: z.array(tacticPlayerSchema),
    teamOverall: z.number().optional().default(0),
  }),
  collective: z.object({
    defensiveLine: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    mentality: z.enum(['DEFENSIVE', 'BALANCED', 'ATTACKING']),
    passingStyle: z.enum(['SHORT', 'MIXED', 'DIRECT']),
    pressing: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    tempo: z.enum(['SLOW', 'NORMAL', 'FAST']),
    width: z.enum(['NARROW', 'BALANCED', 'WIDE']),
  }),
  formation: tacticFormationSchema,
  id: z.string(),
  instructions: z.array(tacticInstructionSchema),
  slots: z.array(tacticSlotSchema),
});

const tacticResponseSchema = z.object({
  tactic: tacticSchema,
});

export type TacticFormation = z.infer<typeof tacticFormationSchema>;
export type TacticPlayerPosition = z.infer<typeof tacticPlayerPositionSchema>;
export type TacticPlayer = z.infer<typeof tacticPlayerSchema>;
export type TacticSlot = z.infer<typeof tacticSlotSchema>;
export type TacticInstruction = z.infer<typeof tacticInstructionSchema>;
export type Tactic = z.infer<typeof tacticSchema>;
export type TacticResponse = z.infer<typeof tacticResponseSchema>;
export type SaveTacticPayload = {
  defensiveLine: Tactic['collective']['defensiveLine'];
  formation: TacticFormation;
  instructions: TacticInstruction[];
  mentality: Tactic['collective']['mentality'];
  passingStyle: Tactic['collective']['passingStyle'];
  pressing: Tactic['collective']['pressing'];
  slots: { playerId?: string | null; slotKey: string }[];
  tempo: Tactic['collective']['tempo'];
  width: Tactic['collective']['width'];
};

export function getMyTactic() {
  return getJson('/tactics/me', tacticResponseSchema);
}

export function saveMyTactic(input: SaveTacticPayload) {
  return request('/tactics/me', tacticResponseSchema, {
    body: JSON.stringify(input),
    method: 'PUT',
  });
}
