import { z } from 'zod';

export const tacticFormationSchema = z.enum([
  'FOUR_FOUR_TWO',
  'FOUR_THREE_THREE',
  'FOUR_TWO_THREE_ONE',
  'THREE_FIVE_TWO',
  'FIVE_THREE_TWO',
]);

export const saveTacticSchema = z.object({
  defensiveLine: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  formation: tacticFormationSchema,
  instructions: z
    .array(
      z.object({
        marking: z.enum(['ZONAL', 'NORMAL', 'TIGHT']),
        passes: z.enum(['SAFE', 'BALANCED', 'RISKY']),
        playerId: z.string().min(1),
        pressing: z.enum(['CONSERVE', 'NORMAL', 'INTENSE']),
        runs: z.enum(['NO', 'BALANCED', 'YES']),
        shooting: z.enum(['RARE', 'NORMAL', 'FREQUENT']),
        support: z.enum(['DEFEND', 'BALANCED', 'ATTACK']),
      }),
    )
    .max(25),
  mentality: z.enum(['DEFENSIVE', 'BALANCED', 'ATTACKING']),
  passingStyle: z.enum(['SHORT', 'MIXED', 'DIRECT']),
  pressing: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  slots: z
    .array(
      z.object({
        playerId: z.string().min(1).nullable().optional(),
        slotKey: z.string().min(1),
      }),
    )
    .max(11),
  tempo: z.enum(['SLOW', 'NORMAL', 'FAST']),
  width: z.enum(['NARROW', 'BALANCED', 'WIDE']),
});

export type SaveTacticPayload = z.infer<typeof saveTacticSchema>;
