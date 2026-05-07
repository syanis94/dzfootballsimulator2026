import { z } from 'zod';

import { getJson, postJson } from '@/core/network/api-client';

export const transferPlayerPositionSchema = z.enum([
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

export const transferMarketSourceSchema = z.enum(['FREE_AGENT', 'LISTED_BY_CLUB']);
export const transferMarketSourceFilterSchema = z.enum(['ALL', 'FREE_AGENT', 'LISTED_BY_CLUB']);
export const transferPreferredFootSchema = z.enum(['LEFT', 'RIGHT', 'BOTH']);
export const transferNegotiationRoleSchema = z.enum(['BACKUP', 'PROSPECT', 'ROTATION', 'IMPORTANT', 'KEY_PLAYER']);
export const transferNegotiationStatusSchema = z.enum([
  'ACCEPTED',
  'CANCELLED',
  'CLUB_COUNTERED',
  'EXPIRED',
  'PLAYER_COUNTERED',
  'REJECTED',
  'WAITING_CLUB',
  'WAITING_PLAYER',
]);
export const transferNegotiationStageSchema = z.enum(['CLUB', 'PLAYER', 'COMPLETED']);
export const transferNegotiationKindSchema = z.enum(['TRANSFER', 'FREE_AGENT', 'CONTRACT_RENEWAL']);
export const transferNegotiationActorSchema = z.enum(['BUYER_MANAGER', 'SELLER_CLUB', 'PLAYER_AGENT', 'SYSTEM']);
export const transferNegotiationDecisionSchema = z.enum(['OFFER', 'ACCEPT', 'COUNTER', 'REJECT', 'WALK_AWAY', 'CANCEL']);
export const sellerNegotiationDecisionSchema = z.enum(['ACCEPT', 'COUNTER', 'REJECT']);

const transferPlayerAttributesSchema = z.object({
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

const transferWindowSchema = z.object({
  arrivalLabel: z.string(),
  arrivalMode: z.enum(['IMMEDIATE', 'NEXT_WINDOW']),
  closesAt: z.string().nullable(),
  code: z.enum(['CLOSED', 'SUMMER', 'WINTER']),
  currentWindowLabel: z.string().nullable(),
  daysRemaining: z.number().nullable(),
  isOpen: z.boolean(),
  negotiationsAllowed: z.boolean(),
  nextWindowClosesAt: z.string(),
  nextWindowLabel: z.string(),
  nextWindowOpensAt: z.string(),
});

const transferMarketPlayerSchema = z.object({
  affordability: z.enum(['BUDGET_OK', 'EXPENSIVE']),
  attributes: transferPlayerAttributesSchema,
  age: z.number(),
  arrivalLabel: z.string(),
  arrivalMode: z.enum(['IMMEDIATE', 'NEXT_WINDOW']),
  clubCrestUrl: z.string().nullable().optional(),
  clubName: z.string().nullable(),
  contractExpiresAt: z.string().nullable(),
  displayName: z.string(),
  id: z.string(),
  negotiationStatusLabel: z.string(),
  overall: z.number(),
  position: transferPlayerPositionSchema,
  preferredFoot: transferPreferredFootSchema,
  potential: z.number(),
  releaseClauseMinor: z.number().nullable(),
  salaryMinor: z.number(),
  source: transferMarketSourceSchema,
  sourceLabel: z.string(),
  valueMinor: z.number(),
});

export const transferMarketOfficeSchema = z.object({
  club: z.object({
    id: z.string(),
    name: z.string(),
  }),
  filters: z.object({
    age: z.object({
      max: z.number(),
      min: z.number(),
    }),
    overall: z.object({
      max: z.number(),
      min: z.number(),
    }),
    positions: z.array(transferPlayerPositionSchema),
    potential: z.object({
      max: z.number(),
      min: z.number(),
    }),
    priceMinor: z.object({
      max: z.number(),
      min: z.number(),
    }),
    sources: z.array(transferMarketSourceFilterSchema),
  }),
  players: z.array(transferMarketPlayerSchema),
  summary: z.object({
    availablePlayers: z.number(),
    averageTargetPlayerValueMinor: z.number(),
    freeAgents: z.number(),
    listedByClub: z.number(),
    maxSuggestedSignings: z.number(),
    retiredFiltered: z.number(),
    safeTransferBudgetMinor: z.number(),
    transferPressure: z.number(),
  }),
  window: transferWindowSchema,
});

const transferMarketResponseSchema = z.object({
  transferMarket: transferMarketOfficeSchema,
});

const transferNegotiationClubSchema = z.object({
  budgetMinor: z.number(),
  id: z.string(),
  kind: z.enum(['BOT', 'HUMAN']),
  name: z.string(),
  reputation: z.number(),
  seasonId: z.string().nullable(),
  squadStrength: z.number(),
});

const transferNegotiationPlayerSchema = z.object({
  age: z.number(),
  clubId: z.string().nullable(),
  clubKind: z.enum(['BOT', 'HUMAN']).nullable(),
  clubName: z.string().nullable(),
  currentSalaryMinor: z.number().nullable(),
  displayName: z.string(),
  id: z.string(),
  marketValueMinor: z.number(),
  morale: z.number(),
  overall: z.number(),
  personality: z.string(),
  position: z.string(),
  potential: z.number(),
});

const transferNegotiationItemSchema = z.object({
  acceptedAt: z.string().nullable(),
  buyerClub: transferNegotiationClubSchema,
  buyerClubId: z.string(),
  cashAddonMinor: z.number(),
  createdAt: z.string(),
  exchangePlayer: transferNegotiationPlayerSchema.nullable(),
  exchangePlayerId: z.string().nullable(),
  expiresAt: z.string().nullable(),
  id: z.string(),
  kind: transferNegotiationKindSchema,
  metadata: z.record(z.string(), z.unknown()).nullable(),
  patience: z.number(),
  player: transferNegotiationPlayerSchema,
  playerId: z.string(),
  releaseClauseMinor: z.number().nullable(),
  responseDueAt: z.string().nullable(),
  role: transferNegotiationRoleSchema.nullable(),
  round: z.number(),
  salaryMinor: z.number().nullable(),
  sellerClub: transferNegotiationClubSchema.nullable(),
  sellerClubId: z.string().nullable(),
  signingBonusMinor: z.number(),
  stage: transferNegotiationStageSchema,
  status: transferNegotiationStatusSchema,
  transferFeeMinor: z.number(),
  updatedAt: z.string(),
  years: z.number().nullable(),
});

const transferNegotiationTimelineItemSchema = z.object({
  acceptanceScore: z.number().nullable(),
  actor: transferNegotiationActorSchema,
  cashAddonMinor: z.number(),
  createdAt: z.string(),
  decision: transferNegotiationDecisionSchema,
  exchangePlayerId: z.string().nullable(),
  id: z.string(),
  message: z.string(),
  releaseClauseMinor: z.number().nullable(),
  role: transferNegotiationRoleSchema.nullable(),
  salaryMinor: z.number().nullable(),
  signingBonusMinor: z.number(),
  transferFeeMinor: z.number(),
  years: z.number().nullable(),
});

export const transferNegotiationViewSchema = z.object({
  negotiation: transferNegotiationItemSchema,
  timeline: z.array(transferNegotiationTimelineItemSchema),
});

export const transferNegotiationResponseSchema = z.object({
  negotiation: transferNegotiationViewSchema,
});

export const transferNegotiationsResponseSchema = z.object({
  negotiations: z.array(transferNegotiationViewSchema),
});

const transferNegotiationTermsSchema = z.object({
  cashAddonMinor: z.number().int().min(0).optional(),
  exchangePlayerId: z.string().nullable().optional(),
  releaseClauseMinor: z.number().int().min(0).nullable().optional(),
  role: transferNegotiationRoleSchema.optional(),
  salaryMinor: z.number().int().min(0).optional(),
  signingBonusMinor: z.number().int().min(0).optional(),
  transferFeeMinor: z.number().int().min(0).optional(),
  years: z.number().int().min(1).max(5).optional(),
});

export type TransferMarketOffice = z.infer<typeof transferMarketOfficeSchema>;
export type TransferMarketPlayer = TransferMarketOffice['players'][number];
export type TransferMarketSource = z.infer<typeof transferMarketSourceSchema>;
export type TransferMarketSourceFilter = z.infer<typeof transferMarketSourceFilterSchema>;
export type TransferPlayerPosition = z.infer<typeof transferPlayerPositionSchema>;
export type TransferNegotiationRole = z.infer<typeof transferNegotiationRoleSchema>;
export type TransferNegotiationStatus = z.infer<typeof transferNegotiationStatusSchema>;
export type TransferNegotiationView = z.infer<typeof transferNegotiationViewSchema>;
export type TransferNegotiationTerms = z.infer<typeof transferNegotiationTermsSchema>;
export type SellerNegotiationDecision = z.infer<typeof sellerNegotiationDecisionSchema>;
export type CreateTransferNegotiationInput = {
  playerId: string;
  terms: TransferNegotiationTerms;
};
export type SendTransferNegotiationOfferInput = {
  negotiationId: string;
  terms: TransferNegotiationTerms;
};
export type SellerTransferNegotiationResponseInput = {
  decision: SellerNegotiationDecision;
  negotiationId: string;
  terms?: TransferNegotiationTerms;
};

export function getTransferMarket() {
  return getJson('/transfers/market', transferMarketResponseSchema);
}

export function listTransferNegotiations() {
  return getJson('/transfers/negotiations', transferNegotiationsResponseSchema);
}

export function createTransferNegotiation(input: CreateTransferNegotiationInput) {
  return postJson('/transfers/negotiations', transferNegotiationResponseSchema, input);
}

export function sendTransferNegotiationOffer(input: SendTransferNegotiationOfferInput) {
  return postJson(`/transfers/negotiations/${input.negotiationId}/offers`, transferNegotiationResponseSchema, {
    terms: input.terms,
  });
}

export function respondTransferNegotiationAsSeller(input: SellerTransferNegotiationResponseInput) {
  return postJson(`/transfers/negotiations/${input.negotiationId}/seller-response`, transferNegotiationResponseSchema, {
    decision: input.decision,
    terms: input.terms,
  });
}

export function cancelTransferNegotiation(negotiationId: string) {
  return postJson(`/transfers/negotiations/${negotiationId}/cancel`, transferNegotiationResponseSchema, {});
}
