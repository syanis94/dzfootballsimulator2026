import type { Server as HttpServer } from 'node:http';

import { Server } from 'socket.io';

import { corsOrigins } from '../config/env.js';
import { verifyAccessToken } from '../modules/auth/token.service.js';
import { prisma } from '../database/prisma.js';
import { createFriendsRepository } from '../modules/friends/friends.repository.js';

let friendsIo: Server | null = null;

const onlineUsers = new Set<string>();
const friendsRepo = createFriendsRepository(prisma);

export function attachFriendsRealtime(httpServer: HttpServer) {
  friendsIo = new Server(httpServer, {
    cors: {
      credentials: true,
      origin: corsOrigins,
    },
    path: '/friends-ws',
  });

  friendsIo.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token ?? socket.handshake.query?.token;
      if (!token || typeof token !== 'string') {
        next(new Error('Authentication required'));
        return;
      }
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  friendsIo.on('connection', async (socket) => {
    const userId = socket.data.userId as string;
    socket.join(buildUserRoom(userId));
    onlineUsers.add(userId);

    // Notify friends that user is online
    await notifyPresence(userId, true);

    // Update last active
    friendsRepo.updateUserLastActive(userId).catch(() => {});

    socket.on('disconnect', async () => {
      onlineUsers.delete(userId);
      await notifyPresence(userId, false);
    });
  });

  return friendsIo;
}

async function notifyPresence(userId: string, isOnline: boolean) {
  if (!friendsIo) return;

  try {
    const friends = await friendsRepo.listFriends(userId);
    const event = isOnline ? 'friend:online' : 'friend:offline';
    for (const friend of friends) {
      friendsIo.to(buildUserRoom(friend.userId)).emit(event, { userId });
    }
  } catch {
    // Silently ignore presence errors
  }
}

export function emitFriendMessage(receiverId: string, message: unknown) {
  friendsIo?.to(buildUserRoom(receiverId)).emit('friend:message', message);
}

export function emitFriendRequest(receiverId: string, data: { friendshipId: string; requesterId: string }) {
  friendsIo?.to(buildUserRoom(receiverId)).emit('friend:request', data);
}

export function emitFriendlyChallenge(challengedClubId: string, challenge: unknown) {
  // We emit to the club owner by finding their user room through the club id
  // Since we don't have the owner user id here, we emit to a club room
  // The client should join this room as well
  friendsIo?.to(buildClubRoom(challengedClubId)).emit('friend:challenge', challenge);
}

export function isUserOnline(userId: string): boolean {
  return onlineUsers.has(userId);
}

function buildUserRoom(userId: string) {
  return `user:${userId}`;
}

function buildClubRoom(clubId: string) {
  return `club:${clubId}`;
}
