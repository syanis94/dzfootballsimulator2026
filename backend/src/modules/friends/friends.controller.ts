import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createFriendsRepository } from './friends.repository.js';
import {
  blockUserSchema,
  getMessagesSchema,
  respondChallengeSchema,
  searchUsersSchema,
  sendChallengeSchema,
  sendFriendRequestSchema,
  sendMessageSchema,
} from './friends.schemas.js';
import { FriendsService } from './friends.service.js';
import { emitFriendMessage, emitFriendRequest, emitFriendlyChallenge } from '../../realtime/friends-realtime.js';

const friendsService = new FriendsService(createFriendsRepository(prisma));

export async function listFriends(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const friends = await friendsService.listFriends(auth.userId);
  response.json({ friends });
}

export async function getFriendCounts(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const counts = await friendsService.getFriendCounts(auth.userId);
  response.json(counts);
}

export async function listPendingRequests(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const requests = await friendsService.listPendingRequests(auth.userId);
  response.json({ requests });
}

export async function listSentRequests(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const requests = await friendsService.listSentRequests(auth.userId);
  response.json({ requests });
}

export async function sendFriendRequest(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = sendFriendRequestSchema.parse(request.body);
  const friendship = await friendsService.sendFriendRequest(auth.userId, input);

  emitFriendRequest(friendship.receiverId, {
    friendshipId: friendship.id,
    requesterId: auth.userId,
  });

  response.status(201).json({ friendship });
}

export async function acceptFriendRequest(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const friendship = await friendsService.acceptFriendRequest(request.params.id, auth.userId);
  response.json({ friendship });
}

export async function rejectFriendRequest(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const friendship = await friendsService.rejectFriendRequest(request.params.id, auth.userId);
  response.json({ friendship });
}

export async function removeFriend(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  await friendsService.removeFriend(request.params.id, auth.userId);
  response.json({ success: true });
}

export async function blockUser(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = blockUserSchema.parse(request.body);
  await friendsService.blockUser(auth.userId, input.userId);
  response.json({ success: true });
}

export async function searchUsers(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { q } = searchUsersSchema.parse(request.query);
  const results = await friendsService.searchUsers(q, auth.userId);
  response.json({ results });
}

export async function getMessages(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { cursor, limit } = getMessagesSchema.parse(request.query);
  const result = await friendsService.getMessages(auth.userId, request.params.friendId, cursor, limit);
  response.json(result);
}

export async function sendMessage(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { content } = sendMessageSchema.parse(request.body);
  const message = await friendsService.sendMessage(auth.userId, request.params.friendId, content);

  emitFriendMessage(request.params.friendId, message);

  response.status(201).json({ message });
}

export async function markMessagesRead(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  await friendsService.markMessagesRead(auth.userId, request.params.friendId);
  response.json({ success: true });
}

export async function sendChallenge(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { friendClubId } = sendChallengeSchema.parse(request.body);
  const challenge = await friendsService.createFriendlyChallenge(auth.userId, friendClubId);

  emitFriendlyChallenge(challenge.challengedClubId, challenge);

  response.status(201).json({ challenge });
}

export async function listChallenges(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const challenges = await friendsService.listPendingChallenges(auth.userId);
  response.json({ challenges });
}

export async function respondToChallenge(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { accept } = respondChallengeSchema.parse(request.body);
  const challenge = await friendsService.respondToChallenge(request.params.id, auth.userId, accept);
  response.json({ challenge });
}
