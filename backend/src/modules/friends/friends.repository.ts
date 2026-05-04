import type { PrismaClient } from '@prisma/client';

const FRIEND_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FRIEND_CODE_LENGTH = 8;

export function generateFriendCode(): string {
  let code = '';
  for (let i = 0; i < FRIEND_CODE_LENGTH; i++) {
    code += FRIEND_CODE_CHARS.charAt(Math.floor(Math.random() * FRIEND_CODE_CHARS.length));
  }
  return code;
}

export function createFriendsRepository(prisma: PrismaClient) {
  return {
    async findUserByFriendCode(code: string) {
      return prisma.user.findUnique({
        include: { club: { select: { id: true, name: true } } },
        where: { friendCode: code },
      });
    },

    async searchUsers(query: string, currentUserId: string, limit = 20) {
      const users = await prisma.user.findMany({
        include: {
          club: { select: { id: true, name: true } },
        },
        take: limit,
        where: {
          id: { not: currentUserId },
          OR: [
            { managerName: { contains: query, mode: 'insensitive' } },
            { friendCode: { equals: query.toUpperCase() } },
            { club: { name: { contains: query, mode: 'insensitive' } } },
          ],
        },
      });

      return users.map((u) => ({
        clubName: u.club?.name ?? null,
        friendCode: u.friendCode,
        managerName: u.managerName,
        userId: u.id,
      }));
    },

    async sendFriendRequest(requesterId: string, receiverId: string) {
      return prisma.friendship.create({
        data: {
          receiverId,
          requesterId,
          status: 'PENDING',
        },
      });
    },

    async findExistingFriendship(userId1: string, userId2: string) {
      return prisma.friendship.findFirst({
        where: {
          OR: [
            { requesterId: userId1, receiverId: userId2 },
            { requesterId: userId2, receiverId: userId1 },
          ],
        },
      });
    },

    async countAcceptedFriends(userId: string) {
      return prisma.friendship.count({
        where: {
          status: 'ACCEPTED',
          OR: [
            { requesterId: userId },
            { receiverId: userId },
          ],
        },
      });
    },

    async acceptFriendRequest(friendshipId: string, userId: string) {
      return prisma.friendship.update({
        data: { status: 'ACCEPTED' },
        where: {
          id: friendshipId,
          receiverId: userId,
          status: 'PENDING',
        },
      });
    },

    async rejectFriendRequest(friendshipId: string, userId: string) {
      return prisma.friendship.update({
        data: { status: 'REJECTED' },
        where: {
          id: friendshipId,
          receiverId: userId,
          status: 'PENDING',
        },
      });
    },

    async removeFriend(friendshipId: string, userId: string) {
      return prisma.friendship.delete({
        where: {
          id: friendshipId,
          OR: [
            { requesterId: userId },
            { receiverId: userId },
          ],
        },
      });
    },

    async blockUser(requesterId: string, receiverId: string) {
      const existing = await prisma.friendship.findFirst({
        where: {
          OR: [
            { requesterId, receiverId },
            { requesterId: receiverId, receiverId: requesterId },
          ],
        },
      });

      if (existing) {
        return prisma.friendship.update({
          data: { status: 'BLOCKED', requesterId, receiverId },
          where: { id: existing.id },
        });
      }

      return prisma.friendship.create({
        data: {
          receiverId,
          requesterId,
          status: 'BLOCKED',
        },
      });
    },

    async listFriends(userId: string) {
      const friendships = await prisma.friendship.findMany({
        include: {
          receiver: {
            include: {
              club: {
                include: { division: { select: { name: true } } },
                select: { id: true, name: true, division: true },
              },
            },
          },
          requester: {
            include: {
              club: {
                include: { division: { select: { name: true } } },
                select: { id: true, name: true, division: true },
              },
            },
          },
        },
        where: {
          status: 'ACCEPTED',
          OR: [
            { requesterId: userId },
            { receiverId: userId },
          ],
        },
      });

      return friendships.map((f) => {
        const friend = f.requesterId === userId ? f.receiver : f.requester;
        return {
          friendshipId: f.id,
          userId: friend.id,
          managerName: friend.managerName,
          friendCode: friend.friendCode,
          clubName: friend.club?.name ?? null,
          clubDivision: (friend.club as { division?: { name: string } | null })?.division?.name ?? null,
          lastActiveAt: friend.lastActiveAt?.toISOString() ?? null,
        };
      });
    },

    async listPendingRequests(userId: string) {
      const requests = await prisma.friendship.findMany({
        include: {
          requester: {
            include: { club: { select: { id: true, name: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
        where: {
          receiverId: userId,
          status: 'PENDING',
        },
      });

      return requests.map((r) => ({
        createdAt: r.createdAt.toISOString(),
        id: r.id,
        requester: {
          clubName: r.requester.club?.name ?? null,
          friendCode: r.requester.friendCode,
          managerName: r.requester.managerName,
          userId: r.requester.id,
        },
      }));
    },

    async listSentRequests(userId: string) {
      const requests = await prisma.friendship.findMany({
        include: {
          receiver: {
            include: { club: { select: { id: true, name: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
        where: {
          requesterId: userId,
          status: 'PENDING',
        },
      });

      return requests.map((r) => ({
        createdAt: r.createdAt.toISOString(),
        id: r.id,
        receiver: {
          clubName: r.receiver.club?.name ?? null,
          friendCode: r.receiver.friendCode,
          managerName: r.receiver.managerName,
          userId: r.receiver.id,
        },
      }));
    },

    async getFriendCounts(userId: string) {
      const [friendCount, pendingRequestCount, unreadMessageCount] = await Promise.all([
        prisma.friendship.count({
          where: {
            status: 'ACCEPTED',
            OR: [{ requesterId: userId }, { receiverId: userId }],
          },
        }),
        prisma.friendship.count({
          where: {
            receiverId: userId,
            status: 'PENDING',
          },
        }),
        prisma.friendMessage.count({
          where: {
            readAt: null,
            receiverId: userId,
          },
        }),
      ]);

      return { friendCount, pendingRequestCount, unreadMessageCount };
    },

    async sendMessage(senderId: string, receiverId: string, content: string) {
      const message = await prisma.friendMessage.create({
        data: { content, receiverId, senderId },
      });

      return {
        content: message.content,
        createdAt: message.createdAt.toISOString(),
        id: message.id,
        readAt: null,
        receiverId: message.receiverId,
        senderId: message.senderId,
      };
    },

    async areFriends(userId1: string, userId2: string) {
      const count = await prisma.friendship.count({
        where: {
          status: 'ACCEPTED',
          OR: [
            { requesterId: userId1, receiverId: userId2 },
            { requesterId: userId2, receiverId: userId1 },
          ],
        },
      });
      return count > 0;
    },

    async getMessages(userId: string, friendId: string, cursor?: string, limit = 20) {
      const messages = await prisma.friendMessage.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        where: {
          OR: [
            { senderId: userId, receiverId: friendId },
            { senderId: friendId, receiverId: userId },
          ],
          ...(cursor ? { createdAt: { lt: new Date(cursor) } } : {}),
        },
      });

      const hasMore = messages.length > limit;
      const results = hasMore ? messages.slice(0, limit) : messages;

      return {
        messages: results.map((m) => ({
          content: m.content,
          createdAt: m.createdAt.toISOString(),
          id: m.id,
          readAt: m.readAt?.toISOString() ?? null,
          receiverId: m.receiverId,
          senderId: m.senderId,
        })),
        nextCursor: hasMore ? results[results.length - 1].createdAt.toISOString() : null,
      };
    },

    async markMessagesRead(userId: string, senderId: string) {
      await prisma.friendMessage.updateMany({
        data: { readAt: new Date() },
        where: {
          readAt: null,
          receiverId: userId,
          senderId,
        },
      });
    },

    async getUnreadMessageCount(userId: string) {
      return prisma.friendMessage.count({
        where: {
          readAt: null,
          receiverId: userId,
        },
      });
    },

    async createFriendlyChallenge(challengerClubId: string, challengedClubId: string, expiresAt: Date) {
      return prisma.friendlyChallenge.create({
        data: {
          challengedClubId,
          challengerClubId,
          expiresAt,
          status: 'PENDING',
        },
        include: {
          challengedClub: { select: { id: true, name: true } },
          challengerClub: { select: { id: true, name: true } },
        },
      });
    },

    async respondToChallenge(challengeId: string, clubId: string, accept: boolean) {
      return prisma.friendlyChallenge.update({
        data: { status: accept ? 'ACCEPTED' : 'REJECTED' },
        include: {
          challengedClub: { select: { id: true, name: true } },
          challengerClub: { select: { id: true, name: true } },
        },
        where: {
          id: challengeId,
          challengedClubId: clubId,
          status: 'PENDING',
        },
      });
    },

    async listPendingChallenges(clubId: string) {
      const challenges = await prisma.friendlyChallenge.findMany({
        include: {
          challengedClub: { select: { id: true, name: true } },
          challengerClub: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        where: {
          challengedClubId: clubId,
          status: 'PENDING',
          expiresAt: { gt: new Date() },
        },
      });

      return challenges.map((c) => ({
        challengedClubId: c.challengedClubId,
        challengedClubName: c.challengedClub.name,
        challengerClubId: c.challengerClubId,
        challengerClubName: c.challengerClub.name,
        createdAt: c.createdAt.toISOString(),
        expiresAt: c.expiresAt.toISOString(),
        id: c.id,
        status: c.status as 'PENDING',
      }));
    },

    async countPendingChallengesSent(clubId: string) {
      return prisma.friendlyChallenge.count({
        where: {
          challengerClubId: clubId,
          status: 'PENDING',
          expiresAt: { gt: new Date() },
        },
      });
    },

    async getClubByUserId(userId: string) {
      return prisma.club.findUnique({
        where: { ownerId: userId },
      });
    },

    async getChallengeById(challengeId: string) {
      return prisma.friendlyChallenge.findUnique({
        include: {
          challengedClub: { select: { id: true, name: true, ownerId: true } },
          challengerClub: { select: { id: true, name: true, ownerId: true } },
        },
        where: { id: challengeId },
      });
    },

    async updateUserLastActive(userId: string) {
      await prisma.user.update({
        data: { lastActiveAt: new Date() },
        where: { id: userId },
      });
    },

    async generateUniqueFriendCode(): Promise<string> {
      for (let attempt = 0; attempt < 20; attempt++) {
        const code = generateFriendCode();
        const existing = await prisma.user.findUnique({ where: { friendCode: code } });
        if (!existing) {
          return code;
        }
      }
      throw new Error('Unable to generate a unique friend code after 20 attempts.');
    },
  };
}

export type FriendsRepository = ReturnType<typeof createFriendsRepository>;
