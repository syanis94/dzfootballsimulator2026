import { z } from 'zod';

export const sendFriendRequestSchema = z.object({
  friendCode: z.string().trim().length(8).toUpperCase().optional(),
  userId: z.string().min(1).optional(),
}).refine(
  (data) => data.friendCode || data.userId,
  { message: 'Either friendCode or userId must be provided.' },
);

export const blockUserSchema = z.object({
  userId: z.string().min(1),
});

export const searchUsersSchema = z.object({
  q: z.string().trim().min(1).max(100),
});

export const getMessagesSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(500),
});

export const sendChallengeSchema = z.object({
  friendClubId: z.string().min(1),
  scheduledAt: z.string().datetime().optional(),
  venue: z.enum(['AWAY', 'HOME', 'NEUTRAL']).default('HOME'),
});

export const respondChallengeSchema = z.object({
  accept: z.boolean(),
});

export type SendFriendRequestInput = z.infer<typeof sendFriendRequestSchema>;
export type BlockUserInput = z.infer<typeof blockUserSchema>;
export type SearchUsersInput = z.infer<typeof searchUsersSchema>;
export type GetMessagesInput = z.infer<typeof getMessagesSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type SendChallengeInput = z.infer<typeof sendChallengeSchema>;
export type RespondChallengeInput = z.infer<typeof respondChallengeSchema>;
