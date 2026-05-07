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

function param(request: Request, name: string): string {
  const value = request.params[name];
  return typeof value === 'string' ? value : String(value);
}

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

export async function getUnreadCountsPerFriend(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const repo = createFriendsRepository(prisma);
  const counts = await repo.getUnreadCountsPerFriend(auth.userId);
  response.json({ unreadPerFriend: counts });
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

  // Return a normalized shape the mobile client can parse
  response.status(201).json({
    friendship: {
      createdAt: friendship.createdAt.toISOString(),
      id: friendship.id,
      receiverId: friendship.receiverId,
      requesterId: friendship.requesterId,
      status: friendship.status,
      receiver: { clubId: null, clubName: null, divisionName: null, friendCode: '', id: friendship.receiverId, isOnline: false, lastActiveAt: null, managerName: '' },
      requester: { clubId: null, clubName: null, divisionName: null, friendCode: '', id: friendship.requesterId, isOnline: false, lastActiveAt: null, managerName: '' },
    },
  });
}

export async function acceptFriendRequest(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const friendship = await friendsService.acceptFriendRequest(param(request, 'id'), auth.userId);

  // Notify the requester that their request was accepted
  emitFriendRequest(friendship.requesterId, {
    type: 'accepted',
    friendshipId: friendship.id,
    acceptedBy: auth.userId,
  });

  response.json({
    friendship: {
      createdAt: friendship.createdAt.toISOString(),
      id: friendship.id,
      receiverId: friendship.receiverId,
      requesterId: friendship.requesterId,
      status: friendship.status,
      receiver: { clubId: null, clubName: null, divisionName: null, friendCode: '', id: friendship.receiverId, isOnline: false, lastActiveAt: null, managerName: '' },
      requester: { clubId: null, clubName: null, divisionName: null, friendCode: '', id: friendship.requesterId, isOnline: false, lastActiveAt: null, managerName: '' },
    },
  });
}

export async function rejectFriendRequest(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const friendship = await friendsService.rejectFriendRequest(param(request, 'id'), auth.userId);
  response.json({
    friendship: {
      createdAt: friendship.createdAt.toISOString(),
      id: friendship.id,
      receiverId: friendship.receiverId,
      requesterId: friendship.requesterId,
      status: friendship.status,
      receiver: { clubId: null, clubName: null, divisionName: null, friendCode: '', id: friendship.receiverId, isOnline: false, lastActiveAt: null, managerName: '' },
      requester: { clubId: null, clubName: null, divisionName: null, friendCode: '', id: friendship.requesterId, isOnline: false, lastActiveAt: null, managerName: '' },
    },
  });
}

export async function removeFriend(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  await friendsService.removeFriend(param(request, 'id'), auth.userId);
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
  const result = await friendsService.getMessages(auth.userId, param(request, 'friendId'), cursor, limit);
  response.json(result);
}

export async function sendMessage(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { content } = sendMessageSchema.parse(request.body);
  const friendId = param(request, 'friendId');
  const message = await friendsService.sendMessage(auth.userId, friendId, content);

  emitFriendMessage(friendId, message);

  response.status(201).json({ message });
}

export async function markMessagesRead(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  await friendsService.markMessagesRead(auth.userId, param(request, 'friendId'));
  response.json({ success: true });
}

export async function sendChallenge(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = sendChallengeSchema.parse(request.body);
  const challenge = await friendsService.createFriendlyChallenge(auth.userId, input);

  if (challenge.challengedUserId) {
    emitFriendlyChallenge(challenge.challengedUserId, challenge);
  }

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
  const challenge = await friendsService.respondToChallenge(param(request, 'id'), auth.userId, accept);
  response.json({ challenge });
}
