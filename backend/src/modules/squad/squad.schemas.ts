import { z } from 'zod';

export const updatePlayerStatusSchema = z.object({
  status: z.enum(['AVAILABLE', 'INJURED', 'SUSPENDED', 'TIRED', 'RESERVE']),
});

export const updatePlayerProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  jerseyNumber: z.number().int().min(1).max(99),
});

export const updatePlayerRolesSchema = z.object({
  captainId: z.string().min(1).nullable().optional(),
  leftCornerTakerId: z.string().min(1).nullable().optional(),
  longFreeKickTakerId: z.string().min(1).nullable().optional(),
  penaltyTakerId: z.string().min(1).nullable().optional(),
  rightCornerTakerId: z.string().min(1).nullable().optional(),
  shortFreeKickTakerId: z.string().min(1).nullable().optional(),
});

export const listPlayerForTransferSchema = z.object({
  askingPriceMinor: z.number().int().min(0).nullable().optional(),
});
