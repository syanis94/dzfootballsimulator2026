import { z } from 'zod';

export const negotiationRoleSchema = z.enum(['BACKUP', 'PROSPECT', 'ROTATION', 'IMPORTANT', 'KEY_PLAYER']);

export const negotiationTermsSchema = z.object({
  cashAddonMinor: z.number().int().min(0).optional(),
  exchangePlayerId: z.string().min(1).nullable().optional(),
  releaseClauseMinor: z.number().int().min(0).nullable().optional(),
  role: negotiationRoleSchema.optional(),
  salaryMinor: z.number().int().min(0).optional(),
  signingBonusMinor: z.number().int().min(0).optional(),
  transferFeeMinor: z.number().int().min(0).optional(),
  years: z.number().int().min(1).max(5).optional(),
});

export const createTransferNegotiationSchema = z.object({
  playerId: z.string().min(1),
  terms: negotiationTermsSchema.default({}),
});

export const sendTransferNegotiationOfferSchema = z.object({
  terms: negotiationTermsSchema,
});

export const sellerTransferNegotiationResponseSchema = z.object({
  decision: z.enum(['ACCEPT', 'COUNTER', 'REJECT']),
  terms: negotiationTermsSchema.optional(),
});

export const transferNegotiationParamsSchema = z.object({
  id: z.string().min(1),
});

export type CreateTransferNegotiationInput = z.infer<typeof createTransferNegotiationSchema>;
export type SendTransferNegotiationOfferInput = z.infer<typeof sendTransferNegotiationOfferSchema>;
export type SellerTransferNegotiationResponseInput = z.infer<typeof sellerTransferNegotiationResponseSchema>;
