import { z } from 'zod';

import { getJson, postJson } from '@/core/network/api-client';

export const managerInboxCategorySchema = z.enum([
  'CONTRACT',
  'DISCIPLINE',
  'FRIENDLY',
  'NEWS',
  'PLAYER_MORALE',
  'PLAYER_RAISE',
  'PLAYER_STARTING',
  'PRESS',
  'SOCIAL',
  'TEAM_MORALE',
]);

export const managerInboxPrioritySchema = z.enum(['HIGH', 'MEDIUM', 'LOW']);
export const managerInboxResponseActionSchema = z.enum([
  'ACCEPT_RAISE',
  'ARCHIVE',
  'DELAY_STARTING',
  'DEMAND_TRAINING',
  'DISMISS_CONCERN',
  'ENCOURAGE_PLAYER',
  'FINE_PLAYER',
  'OPEN_NEGOTIATION',
  'PROMISE_STARTING',
  'REASSURE_PLAYER',
  'REJECT_RAISE',
  'WARN_PLAYER',
]);

export const managerInboxItemSchema = z.object({
  actionLabel: z.string().nullable().optional(),
  body: z.string(),
  category: managerInboxCategorySchema,
  createdAt: z.string(),
  fingerprint: z.string(),
  id: z.string(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  priority: managerInboxPrioritySchema,
  readAt: z.string().nullable(),
  resolvedAt: z.string().nullable(),
  source: z.string(),
  summary: z.string(),
  title: z.string(),
  updatedAt: z.string(),
});

export const managerInboxSchema = z.object({
  items: z.array(managerInboxItemSchema),
  playerCount: z.number(),
  socialCount: z.number(),
  unreadCount: z.number(),
  urgentCount: z.number(),
});

export const managerInboxResponseEffectSchema = z.object({
  moraleDelta: z.number(),
  personalityReaction: z.string().optional(),
  playerName: z.string().optional(),
  teamEffect: z.string().optional(),
});

export const managerInboxResponseSchema = z.object({
  inbox: managerInboxSchema,
  responseEffect: managerInboxResponseEffectSchema.nullable().optional(),
});

export type ManagerInboxCategory = z.infer<typeof managerInboxCategorySchema>;
export type ManagerInboxPriority = z.infer<typeof managerInboxPrioritySchema>;
export type ManagerInboxResponseAction = z.infer<typeof managerInboxResponseActionSchema>;
export type ManagerInboxItem = z.infer<typeof managerInboxItemSchema>;
export type ManagerInbox = z.infer<typeof managerInboxSchema>;
export type ManagerInboxResponse = z.infer<typeof managerInboxResponseSchema>;
export type ManagerInboxResponseEffect = z.infer<typeof managerInboxResponseEffectSchema>;
export type MarkManagerInboxReadInput = {
  messageIds?: string[];
};
export type RespondManagerInboxMessageInput = {
  action: ManagerInboxResponseAction;
  messageId: string;
};

export const emptyManagerInbox: ManagerInbox = {
  items: [],
  playerCount: 0,
  socialCount: 0,
  unreadCount: 0,
  urgentCount: 0,
};

export function getManagerInbox() {
  return getJson('/notifications/manager-inbox', managerInboxResponseSchema);
}

export function markManagerInboxRead(input: MarkManagerInboxReadInput = {}) {
  return postJson('/notifications/manager-inbox/read', managerInboxResponseSchema, input);
}

export function respondToManagerInboxMessage(input: RespondManagerInboxMessageInput) {
  return postJson('/notifications/manager-inbox/respond', managerInboxResponseSchema, input);
}

export function purgeManagerInbox() {
  return postJson('/notifications/manager-inbox/purge', managerInboxResponseSchema, {});
}
