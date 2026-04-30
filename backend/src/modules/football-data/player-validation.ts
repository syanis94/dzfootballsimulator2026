import { z } from 'zod';

export const playerPositionSchema = z.enum([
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

export const preferredFootSchema = z.enum(['LEFT', 'RIGHT', 'BOTH']);

export const playerPersonalitySchema = z.enum([
  'PROFESSIONAL',
  'LEADER',
  'AMBITIOUS',
  'SENSITIVE',
  'REBEL',
  'STAR',
  'PROMISING',
]);

const attributeSchema = z.number().int().min(0).max(100);

export const playerAttributesSchema = z.object({
  finishing: attributeSchema,
  pace: attributeSchema,
  passing: attributeSchema,
  stamina: attributeSchema,
  tackling: attributeSchema,
  technique: attributeSchema,
});

export type PlayerAttributes = z.infer<typeof playerAttributesSchema>;
export type PlayerPositionValue = z.infer<typeof playerPositionSchema>;
