import { z } from 'zod';

import { deleteJson, getJson, postJson } from '@/core/network/api-client';

export const friendUserSchema = z.object({
  clubId: z.string().nullable().optional(),
  clubName: z.string().nullable().optional(),
  divisionName: z.string().nullable().optional(),
  friendCode: z.string(),
  friendshipId: z.string().nullable().optional(),
  friendshipStatus: z.string().nullable().optional(),
  theyInvitedYou: z.boolean().optional(),
  id: z.string(),
  isOnline: z.boolean(),
  lastActiveAt: z.string().nullable().optional(),
  managerName: z.string(),
});

export const friendRequestSchema = z.object({
  createdAt: z.string(),
  id: z.string(),
  receiver: friendUserSchema,
  receiverId: z.string(),
  requester: friendUserSchema,
  requesterId: z.string(),
  status: z.string(),
});

export const friendMessageSchema = z.object({
  content: z.string(),
  createdAt: z.string(),
  id: z.string(),
  readAt: z.string().nullable().optional(),
  receiverId: z.string(),
  senderId: z.string(),
});

export const friendCountsSchema = z.object({
  friendCount: z.number(),
  pendingRequestCount: z.number(),
  unreadMessageCount: z.number(),
});

export const friendChallengeSchema = z.object({
  accept: z.boolean().optional(),
  challengedClubId: z.string().optional(),
  challengedClubName: z.string().optional(),
  challengedUserId: z.string().nullable().optional(),
  challengerClubId: z.string().optional(),
  challengerClubName: z.string().optional(),
  challengerUserId: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  expiresAt: z.string().optional(),
  friendClubId: z.string().optional(),
  fixtureId: z.string().nullable().optional(),
  id: z.string(),
  scheduledAt: z.string().nullable().optional(),
  status: z.string().optional(),
  venue: z.string().optional(),
});

const friendsListSchema = z.object({
  friends: z.array(friendUserSchema),
});

const friendCountsResponseSchema = friendCountsSchema;

const friendRequestsSchema = z.object({
  requests: z.array(friendRequestSchema),
});

const friendRequestResponseSchema = z.object({
  friendship: friendRequestSchema,
});

const friendAcceptResponseSchema = z.object({
  friendship: friendRequestSchema,
});

const friendRejectResponseSchema = z.object({
  friendship: friendRequestSchema,
});

const friendDeleteResponseSchema = z.object({
  success: z.boolean(),
});

const friendSearchSchema = z.object({
  results: z.array(friendUserSchema),
});

const friendMessagesSchema = z.object({
  messages: z.array(friendMessageSchema),
  nextCursor: z.string().nullable().optional(),
});

const friendSendMessageSchema = z.object({
  message: friendMessageSchema,
});

const friendMarkReadSchema = z.object({
  success: z.boolean(),
});

const friendChallengeResponseSchema = z.object({
  challenge: friendChallengeSchema,
});

const friendChallengesListSchema = z.object({
  challenges: z.array(friendChallengeSchema),
});

export type FriendUser = z.infer<typeof friendUserSchema>;
export type FriendRequest = z.infer<typeof friendRequestSchema>;
export type FriendMessage = z.infer<typeof friendMessageSchema>;
export type FriendCounts = z.infer<typeof friendCountsSchema>;
export type FriendChallenge = z.infer<typeof friendChallengeSchema>;
export type FriendChallengeVenue = 'AWAY' | 'HOME' | 'NEUTRAL';
export type SendFriendChallengeInput = {
  friendClubId: string;
  scheduledAt?: string;
  venue?: FriendChallengeVenue;
};

export function getFriends() {
  return getJson('/friends', friendsListSchema);
}

export function getFriendCounts() {
  return getJson('/friends/counts', friendCountsResponseSchema);
}

export function getFriendRequests() {
  return getJson('/friends/requests', friendRequestsSchema);
}

export function getSentRequests() {
  return getJson('/friends/sent', friendRequestsSchema);
}

export function sendFriendRequest(friendCode: string) {
  return postJson('/friends/request', friendRequestResponseSchema, { friendCode });
}

export function acceptFriendRequest(id: string) {
  return postJson(`/friends/${id}/accept`, friendAcceptResponseSchema);
}

export function rejectFriendRequest(id: string) {
  return postJson(`/friends/${id}/reject`, friendRejectResponseSchema);
}

export function removeFriend(id: string) {
  return deleteJson(`/friends/${id}`, friendDeleteResponseSchema);
}

export function searchFriends(query: string) {
  return getJson(`/friends/search?q=${encodeURIComponent(query)}`, friendSearchSchema);
}

export function getFriendMessages(friendId: string, cursor?: string, limit?: number) {
  const params = new URLSearchParams();
  if (cursor) params.set('cursor', cursor);
  if (limit) params.set('limit', String(limit));
  const qs = params.toString();
  return getJson(`/friends/${friendId}/messages${qs ? `?${qs}` : ''}`, friendMessagesSchema);
}

export function sendFriendMessage(friendId: string, content: string) {
  return postJson(`/friends/${friendId}/messages`, friendSendMessageSchema, { content });
}

export function markFriendMessagesRead(friendId: string) {
  return postJson(`/friends/${friendId}/messages/read`, friendMarkReadSchema);
}

export function sendFriendChallenge(input: SendFriendChallengeInput | string) {
  const body = typeof input === 'string' ? { friendClubId: input } : input;
  return postJson('/friends/challenge', friendChallengeResponseSchema, body);
}

export function getFriendChallenges() {
  return getJson('/friends/challenges', friendChallengesListSchema);
}

export function respondToFriendChallenge(id: string, accept: boolean) {
  return postJson(`/friends/challenges/${id}/respond`, friendChallengeResponseSchema, { accept });
}

const unreadPerFriendSchema = z.object({
  unreadPerFriend: z.record(z.string(), z.number()),
});

export function getUnreadPerFriend() {
  return getJson('/friends/unread-per-friend', unreadPerFriendSchema);
}
