import { z } from 'zod';

export const chooseSponsorSchema = z.object({
  sponsorId: z.string().trim().min(1),
});

export const updateTicketSettingsSchema = z.object({
  algeriaCupTicketPriceMinor: z.number().int().min(0).max(10_000),
  championshipTicketPriceMinor: z.number().int().min(0).max(10_000),
  wilayaCupTicketPriceMinor: z.number().int().min(0).max(10_000),
});

export const updateMatchBonusesSchema = z.object({
  drawBonusMinor: z.number().int().min(0).max(10_000_000),
  winBonusMinor: z.number().int().min(0).max(10_000_000),
});
