import type { Prisma, PrismaClient } from '@prisma/client';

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

      // Fetch existing friendships with all found users
      const userIds = users.map((u) => u.id);
      const existingFriendships = await prisma.friendship.findMany({
        where: {
          OR: [
            { requesterId: currentUserId, receiverId: { in: userIds } },
            { requesterId: { in: userIds }, receiverId: currentUserId },
          ],
        },
      });

      const friendshipMap = new Map(
        existingFriendships.map((f) => {
          const otherId = f.requesterId === currentUserId ? f.receiverId : f.requesterId;
          return [otherId, f];
        }),
      );

      const onlineThresholdMs = 5 * 60 * 1000;
      return users.map((u) => {
        const fs = friendshipMap.get(u.id);
        return {
          clubId: u.club?.id ?? null,
          clubName: u.club?.name ?? null,
          divisionName: null,
          friendCode: u.friendCode,
          friendshipId: fs?.id ?? null,
          friendshipStatus: fs?.status ?? null,
          // true when THEY sent YOU a request (you can accept directly)
          theyInvitedYou: fs?.status === 'PENDING' && fs.requesterId === u.id,
          id: u.id,
          isOnline: u.lastActiveAt ? Date.now() - u.lastActiveAt.getTime() < onlineThresholdMs : false,
          lastActiveAt: u.lastActiveAt?.toISOString() ?? null,
          managerName: u.managerName,
        };
      });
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
              },
            },
          },
          requester: {
            include: {
              club: {
                include: { division: { select: { name: true } } },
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

      const onlineThresholdMs = 5 * 60 * 1000;
      return friendships.map((f) => {
        const friend = f.requesterId === userId ? f.receiver : f.requester;
        return {
          clubId: friend.club?.id ?? null,
          clubName: friend.club?.name ?? null,
          divisionName: (friend.club as { division?: { name: string } | null })?.division?.name ?? null,
          friendCode: friend.friendCode,
          friendshipId: f.id,
          id: friend.id,
          isOnline: friend.lastActiveAt ? Date.now() - friend.lastActiveAt.getTime() < onlineThresholdMs : false,
          lastActiveAt: friend.lastActiveAt?.toISOString() ?? null,
          managerName: friend.managerName,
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

      const onlineThresholdMs = 5 * 60 * 1000;
      return requests.map((r) => ({
        createdAt: r.createdAt.toISOString(),
        id: r.id,
        receiverId: r.receiverId,
        requesterId: r.requesterId,
        status: r.status,
        requester: {
          clubId: r.requester.club?.id ?? null,
          clubName: r.requester.club?.name ?? null,
          divisionName: null,
          friendCode: r.requester.friendCode,
          id: r.requester.id,
          isOnline: r.requester.lastActiveAt ? Date.now() - r.requester.lastActiveAt.getTime() < onlineThresholdMs : false,
          lastActiveAt: r.requester.lastActiveAt?.toISOString() ?? null,
          managerName: r.requester.managerName,
        },
        receiver: {
          clubId: null,
          clubName: null,
          divisionName: null,
          friendCode: '',
          id: r.receiverId,
          isOnline: false,
          lastActiveAt: null,
          managerName: '',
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

      const onlineThresholdMs = 5 * 60 * 1000;
      return requests.map((r) => ({
        createdAt: r.createdAt.toISOString(),
        id: r.id,
        receiverId: r.receiverId,
        requesterId: r.requesterId,
        status: r.status,
        requester: {
          clubId: null,
          clubName: null,
          divisionName: null,
          friendCode: '',
          id: r.requesterId,
          isOnline: false,
          lastActiveAt: null,
          managerName: '',
        },
        receiver: {
          clubId: r.receiver.club?.id ?? null,
          clubName: r.receiver.club?.name ?? null,
          divisionName: null,
          friendCode: r.receiver.friendCode,
          id: r.receiver.id,
          isOnline: r.receiver.lastActiveAt ? Date.now() - r.receiver.lastActiveAt.getTime() < onlineThresholdMs : false,
          lastActiveAt: r.receiver.lastActiveAt?.toISOString() ?? null,
          managerName: r.receiver.managerName,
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

    async getMessages(userId: string, friendId: string, cursor?: string, limit = 50) {
      const messages = await prisma.friendMessage.findMany({
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: limit + 1,
        where: {
          OR: [
            { senderId: userId, receiverId: friendId },
            { senderId: friendId, receiverId: userId },
          ],
          ...(cursor ? { createdAt: { gt: new Date(cursor) } } : {}),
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

    async getUnreadCountsPerFriend(userId: string) {
      const rows = await prisma.friendMessage.groupBy({
        by: ['senderId'],
        where: { receiverId: userId, readAt: null },
        _count: { id: true },
      });
      return Object.fromEntries(rows.map((r) => [r.senderId, r._count.id]));
    },

    async findFixturesNearClubs(clubIds: string[], scheduledAt: Date, windowMs: number) {
      const startsAt = new Date(scheduledAt.getTime() - windowMs);
      const endsAt = new Date(scheduledAt.getTime() + windowMs);
      const fixtures = await prisma.fixture.findMany({
        select: {
          awayClub: { select: { name: true } },
          homeClub: { select: { name: true } },
          id: true,
          scheduledAt: true,
        },
        where: {
          OR: [
            { awayClubId: { in: clubIds } },
            { homeClubId: { in: clubIds } },
          ],
          scheduledAt: {
            gte: startsAt,
            lte: endsAt,
          },
        },
      });

      return fixtures.map((fixture) => ({
        awayClubName: fixture.awayClub?.name ?? 'Club extérieur',
        homeClubName: fixture.homeClub?.name ?? 'Club domicile',
        id: fixture.id,
        scheduledAt: fixture.scheduledAt,
      }));
    },

    async createFriendlyChallenge(
      challengerClubId: string,
      challengedClubId: string,
      expiresAt: Date,
      input?: { scheduledAt?: Date; venue?: string },
    ) {
      return prisma.friendlyChallenge.create({
        data: {
          challengedClubId,
          challengerClubId,
          expiresAt,
          scheduledAt: input?.scheduledAt,
          status: 'PENDING',
          venue: input?.venue ?? 'HOME',
        },
        include: {
          challengedClub: { select: { id: true, name: true, ownerId: true } },
          challengerClub: { select: { id: true, name: true, ownerId: true } },
        },
      });
    },

    async respondToChallenge(challengeId: string, clubId: string, accept: boolean) {
      return prisma.$transaction(async (tx) => {
        const updated = await tx.friendlyChallenge.update({
          data: { status: accept ? 'ACCEPTED' : 'REJECTED' },
          include: {
            challengedClub: { select: { id: true, name: true, ownerId: true } },
            challengerClub: { select: { id: true, name: true, ownerId: true } },
          },
          where: {
            id: challengeId,
            challengedClubId: clubId,
            status: 'PENDING',
          },
        });

        if (!accept) {
          return updated;
        }

        const fixtureId = await createFriendlyFixtureInTransaction(tx, {
          challengedClubId: updated.challengedClubId,
          challengerClubId: updated.challengerClubId,
          scheduledAt: updated.scheduledAt,
          venue: updated.venue,
        });

        return tx.friendlyChallenge.update({
          data: { fixtureId },
          include: {
            challengedClub: { select: { id: true, name: true, ownerId: true } },
            challengerClub: { select: { id: true, name: true, ownerId: true } },
          },
          where: { id: updated.id },
        });
      });
    },

    async listPendingChallenges(clubId: string) {
      const challenges = await prisma.friendlyChallenge.findMany({
        include: {
          challengedClub: { select: { id: true, name: true, ownerId: true } },
          challengerClub: { select: { id: true, name: true, ownerId: true } },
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
        challengedUserId: c.challengedClub.ownerId,
        challengerClubId: c.challengerClubId,
        challengerClubName: c.challengerClub.name,
        challengerUserId: c.challengerClub.ownerId,
        createdAt: c.createdAt.toISOString(),
        expiresAt: c.expiresAt.toISOString(),
        fixtureId: c.fixtureId,
        id: c.id,
        scheduledAt: c.scheduledAt?.toISOString() ?? null,
        status: c.status as 'PENDING',
        venue: c.venue,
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

    async getClubById(clubId: string) {
      return prisma.club.findUnique({
        select: { id: true, name: true, ownerId: true },
        where: { id: clubId },
      });
    },

    async createFriendlyFixture(challengerClubId: string, challengedClubId: string, _challengeId: string): Promise<string> {
      return createFriendlyFixtureInTransaction(prisma, {
        challengedClubId,
        challengerClubId,
        scheduledAt: null,
        venue: 'HOME',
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

async function createFriendlyFixtureInTransaction(
  tx: Prisma.TransactionClient | PrismaClient,
  input: {
    challengedClubId: string;
    challengerClubId: string;
    scheduledAt: Date | null;
    venue: string | null;
  },
): Promise<string> {
  const scheduledAt = input.scheduledAt ?? createDefaultFriendlySchedule();

  // Use the challenger club's division + season (they must have one to challenge).
  const club = await tx.club.findUnique({
    include: { division: { include: { season: true } } },
    where: { id: input.challengerClubId },
  });

  if (!club?.divisionId || !club.division?.season?.id) {
    throw new Error('Le club challenger n\'a pas de division ou de saison active.');
  }

  const venue = input.venue ?? 'HOME';
  const homeClubId = venue === 'AWAY' ? input.challengedClubId : input.challengerClubId;
  const awayClubId = venue === 'AWAY' ? input.challengerClubId : input.challengedClubId;

  const fixture = await tx.fixture.create({
    data: {
      awayClubId,
      competitionType: 'FRIENDLY' as never,
      divisionId: club.divisionId,
      homeClubId,
      matchday: -1,
      scheduledAt,
      seasonId: club.division.season.id,
      status: 'SCHEDULED',
    },
  });

  return fixture.id;
}

function createDefaultFriendlySchedule() {
  const scheduledAt = new Date();
  scheduledAt.setDate(scheduledAt.getDate() + 7);
  scheduledAt.setHours(18, 0, 0, 0);
  return scheduledAt;
}

export type FriendsRepository = ReturnType<typeof createFriendsRepository>;
