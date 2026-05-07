import type { Prisma, PrismaClient } from '@prisma/client';

import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';
import type {
  ManagerInboxCategory,
  ManagerInboxContext,
  ManagerInboxDraft,
  ManagerInboxMessage,
  ManagerInboxPriority,
  ManagerInboxRepository,
  ManagerInboxResponseAction,
  ManagerPlayerPromise,
  ManagerPlayerPromiseStatus,
} from './manager-inbox.types.js';

const clubInclude = {
  division: true,
  owner: true,
  players: {
    include: {
      contract: true,
    },
  },
} satisfies Prisma.ClubInclude;

const fixtureInclude = {
  awayClub: {
    include: {
      owner: true,
    },
  },
  homeClub: {
    include: {
      owner: true,
    },
  },
} satisfies Prisma.FixtureInclude;

type ClubWithContext = Prisma.ClubGetPayload<{
  include: typeof clubInclude;
}>;

type FixtureWithContext = Prisma.FixtureGetPayload<{
  include: typeof fixtureInclude;
}>;

type StoredInboxMessage = Prisma.ManagerInboxMessageGetPayload<Record<string, never>>;

export function createManagerInboxRepository(prisma: PrismaClient): ManagerInboxRepository {
  return {
    async findContextByOwnerId(userId) {
      const club = await prisma.club.findFirst({
        include: clubInclude,
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      if (!club) {
        return null;
      }

      const [nextMatch, playedMatchCount, news] = await Promise.all([
        findNextMatch(prisma, club.id),
        countPlayedMatches(prisma, club.id),
        club.divisionId
          ? prisma.leagueNewsArticle.findMany({
              orderBy: {
                createdAt: 'desc',
              },
              take: 8,
              where: {
                divisionId: club.divisionId,
              },
            })
          : [],
      ]);

      return mapContext(club, nextMatch, news, playedMatchCount);
    },
    async adjustPlayerMorale(clubId, playerId, delta) {
      const player = await prisma.player.findFirst({
        select: {
          morale: true,
        },
        where: {
          clubId,
          id: playerId,
        },
      });

      if (!player) {
        return;
      }

      await prisma.player.update({
        data: {
          morale: Math.max(0, Math.min(100, player.morale + delta)),
        },
        where: {
          id: playerId,
        },
      });
    },
    async createPlayerPromise(input) {
      await prisma.managerInboxMessage.create({
        data: {
          actionLabel: null,
          body: 'Promesse manager masquée.',
          category: 'PLAYER_STARTING',
          clubId: input.clubId,
          createdAt: input.promisedAt,
          fingerprint: `promise-starting:${input.playerId}:${input.sourceMessageId ?? input.promisedAt.getTime()}`,
          generatedBy: 'PLAYER_PROMISE',
          metadata: {
            baselineMatchesPlayed: input.baselineMatchesPlayed,
            dueMatchday: input.dueMatchday,
            playerId: input.playerId,
            sourceMessageId: input.sourceMessageId,
            status: 'PENDING',
          },
          priority: 'LOW',
          source: 'Manager',
          summary: 'Promesse de titularisation en attente.',
          title: 'Promesse de titularisation',
          updatedAt: input.promisedAt,
        },
      });
    },
    async findMessageById(clubId, messageId) {
      const message = await prisma.managerInboxMessage.findFirst({
        where: {
          clubId,
          id: messageId,
        },
      });

      return message ? mapMessage(message) : null;
    },
    async listActiveMessages(clubId, category?) {
      const messages = await prisma.managerInboxMessage.findMany({
        orderBy: {
          createdAt: 'desc',
        },
        where: {
          clubId,
          ...(category ? { category } : {}),
          generatedBy: {
            not: 'PLAYER_PROMISE',
          },
          resolvedAt: null,
        },
      });

      return messages.map(mapMessage);
    },
    async listArchivedMessages(clubId, limit = 20) {
      const messages = await prisma.managerInboxMessage.findMany({
        orderBy: {
          resolvedAt: 'desc',
        },
        take: limit,
        where: {
          clubId,
          generatedBy: {
            not: 'PLAYER_PROMISE',
          },
          resolvedAt: {
            not: null,
          },
        },
      });

      return messages.map(mapMessage);
    },
    async listPendingPlayerPromises(clubId) {
      const promises = await prisma.managerInboxMessage.findMany({
        where: {
          clubId,
          generatedBy: 'PLAYER_PROMISE',
          resolvedAt: null,
        },
      });

      return promises.map(mapPromiseMessage).filter((promise): promise is ManagerPlayerPromise => Boolean(promise));
    },
    async markMessagesRead(clubId, messageIds, now) {
      const where: Prisma.ManagerInboxMessageWhereInput = {
        clubId,
        readAt: null,
        resolvedAt: null,
      };

      if (messageIds.length > 0) {
        where.id = {
          in: messageIds,
        };
      }

      await prisma.managerInboxMessage.updateMany({
        data: {
          readAt: now,
          updatedAt: now,
        },
        where,
      });
    },
    async resolveMessageWithResponse(clubId, messageId, response) {
      const message = await prisma.managerInboxMessage.findFirst({
        where: {
          clubId,
          id: messageId,
        },
      });

      if (!message) {
        return;
      }

      await prisma.managerInboxMessage.update({
        data: {
          metadata: {
            ...getMetadataObject(message.metadata),
            managerResponse: {
              action: response.action,
              respondedAt: response.respondedAt.toISOString(),
            },
          },
          readAt: response.respondedAt,
          resolvedAt: response.respondedAt,
          updatedAt: response.respondedAt,
        },
        where: {
          id: message.id,
        },
      });
    },
    async syncGeneratedMessages(clubId, drafts, now) {
      await prisma.$transaction(async (tx) => {
        for (const draft of drafts) {
          const existing = await tx.managerInboxMessage.findUnique({
            where: {
              clubId_fingerprint: {
                clubId,
                fingerprint: draft.fingerprint,
              },
            },
          });

          if (existing?.resolvedAt && hasManagerResponse(existing.metadata)) {
            continue;
          }

          await tx.managerInboxMessage.upsert({
            create: {
              actionLabel: draft.actionLabel ?? null,
              body: draft.body,
              category: draft.category,
              clubId,
              createdAt: draft.createdAt,
              fingerprint: draft.fingerprint,
              generatedBy: draft.generatedBy ?? 'SYSTEM',
              metadata: draft.metadata ?? undefined,
              priority: draft.priority,
              source: draft.source,
              summary: draft.summary,
              title: draft.title,
              updatedAt: now,
            },
            update: {
              actionLabel: draft.actionLabel ?? null,
              body: draft.body,
              category: draft.category,
              metadata: draft.metadata ?? undefined,
              priority: draft.priority,
              resolvedAt: null,
              source: draft.source,
              summary: draft.summary,
              title: draft.title,
              generatedBy: draft.generatedBy ?? 'SYSTEM',
              updatedAt: now,
            },
            where: {
              clubId_fingerprint: {
                clubId,
                fingerprint: draft.fingerprint,
              },
            },
          });
        }

        await tx.managerInboxMessage.updateMany({
          data: {
            resolvedAt: now,
            updatedAt: now,
          },
          where: {
            clubId,
            fingerprint: drafts.length
              ? {
                  notIn: drafts.map((draft) => draft.fingerprint),
                }
              : undefined,
            generatedBy: 'SYSTEM',
            resolvedAt: null,
          },
        });
      });
    },
    async updatePlayerPromiseStatus(clubId, promiseId, status, now) {
      const promise = await prisma.managerInboxMessage.findFirst({
        where: {
          clubId,
          generatedBy: 'PLAYER_PROMISE',
          id: promiseId,
        },
      });

      if (!promise) {
        return;
      }

      await prisma.managerInboxMessage.update({
        data: {
          metadata: {
            ...getMetadataObject(promise.metadata),
            status,
          },
          updatedAt: now,
        },
        where: {
          id: promise.id,
        },
      });
    },
  };
}

function findNextMatch(prisma: PrismaClient, clubId: string) {
  return prisma.fixture.findFirst({
    include: fixtureInclude,
    orderBy: [
      {
        matchday: 'asc',
      },
      {
        scheduledAt: 'asc',
      },
      {
        createdAt: 'asc',
      },
    ],
    where: {
      OR: [
        {
          homeClubId: clubId,
        },
        {
          awayClubId: clubId,
        },
      ],
      status: {
        in: ['SCHEDULED', 'POSTPONED'],
      },
    },
  });
}

function countPlayedMatches(prisma: PrismaClient, clubId: string) {
  return prisma.fixture.count({
    where: {
      OR: [
        {
          homeClubId: clubId,
        },
        {
          awayClubId: clubId,
        },
      ],
      status: 'PLAYED',
    },
  });
}

function mapContext(
  club: ClubWithContext,
  nextMatch: FixtureWithContext | null,
  news: Array<{
    body: string;
    createdAt: Date;
    id: string;
    source: string;
    summary: string;
    title: string;
    type: string;
  }>,
  playedMatchCount: number,
): ManagerInboxContext {
  const players = club.players.map((player) => ({
    contract: player.contract
      ? {
          expiresAt: player.contract.expiresAt,
          salaryMinor: player.contract.salaryMinor,
        }
      : null,
    displayName: player.displayName,
    form: player.form,
    id: player.id,
    matchesPlayedThisDivisionCycle: player.matchesPlayedThisDivisionCycle,
    morale: player.morale,
    overall: player.overallCurrent,
    personality: player.personality,
    potential: player.potential,
  }));

  return {
    club: {
      createdAt: club.createdAt,
      divisionId: club.divisionId,
      divisionName: club.division?.name ?? null,
      finance: {
        algeriaCupTicketPriceMinor: club.algeriaCupTicketPriceMinor,
        budgetMinor: club.budgetMinor,
        championshipTicketPriceMinor: club.championshipTicketPriceMinor,
        divisionLevel: (club.division?.level ?? 'WILAYA') as DivisionLevelCode,
        matchDrawBonusMinor: club.matchDrawBonusMinor,
        matchWinBonusMinor: club.matchWinBonusMinor,
        monthlyRevenueBase: club.monthlyRevenueBase,
        monthlySalaryBill: club.monthlySalaryBill,
        reputation: club.reputation,
        sponsorExpiresAt: club.sponsorExpiresAt,
        sponsorMonthlyIncomeMinor: club.sponsorMonthlyIncomeMinor,
        sponsorTier: club.sponsorTier,
        stadiumAvgAttendanceRate: club.stadiumAvgAttendanceRate,
        stadiumCapacity: club.stadiumCapacity,
        stadiumConcessionRate: club.stadiumConcessionRate,
        stadiumMaintenanceCostMinor: club.stadiumMaintenanceCostMinor,
        stadiumTicketPriceMinor: club.stadiumTicketPriceMinor,
        wilayaCupTicketPriceMinor: club.wilayaCupTicketPriceMinor,
      },
      id: club.id,
      managerName: club.owner?.managerName ?? club.managerName,
      name: club.name,
    },
    news: news.map((article) => ({
      body: article.body,
      createdAt: article.createdAt,
      id: article.id,
      source: article.source,
      summary: article.summary,
      title: article.title,
      type: article.type,
    })),
    nextMatch: nextMatch ? mapFixture(nextMatch) : null,
    playedMatchCount,
    players,
    teamOverall: calculateTeamOverall(players.map((player) => player.overall), club.squadStrength),
  };
}

function mapFixture(fixture: FixtureWithContext): NonNullable<ManagerInboxContext['nextMatch']> {
  return {
    awayClubId: fixture.awayClubId,
    awayClubName: fixture.awayClub?.name ?? 'Adversaire',
    awayManagerName: fixture.awayClub?.owner?.managerName ?? fixture.awayClub?.managerName ?? null,
    homeClubId: fixture.homeClubId,
    homeClubName: fixture.homeClub?.name ?? 'Adversaire',
    homeManagerName: fixture.homeClub?.owner?.managerName ?? fixture.homeClub?.managerName ?? null,
    id: fixture.id,
    matchday: fixture.matchday,
    scheduledAt: fixture.scheduledAt,
  };
}

function calculateTeamOverall(overalls: number[], fallback: number) {
  if (overalls.length === 0) {
    return fallback;
  }

  return Math.round(overalls.reduce((sum, overall) => sum + overall, 0) / overalls.length);
}

function mapMessage(message: StoredInboxMessage): ManagerInboxMessage {
  return {
    actionLabel: message.actionLabel,
    body: message.body,
    category: message.category as ManagerInboxCategory,
    clubId: message.clubId,
    createdAt: message.createdAt,
    fingerprint: message.fingerprint,
    id: message.id,
    metadata: message.metadata,
    priority: message.priority as ManagerInboxPriority,
    readAt: message.readAt,
    resolvedAt: message.resolvedAt,
    responseChoices: getResponseChoicesForCategory(message.category as ManagerInboxCategory),
    source: message.source,
    summary: message.summary,
    title: message.title,
    updatedAt: message.updatedAt,
  };
}

function getResponseChoicesForCategory(category: ManagerInboxCategory): ManagerInboxResponseAction[] {
  switch (category) {
    case 'PLAYER_STARTING':
      return ['PROMISE_STARTING', 'DELAY_STARTING', 'DEMAND_TRAINING', 'ENCOURAGE_PLAYER', 'ARCHIVE'];
    case 'PLAYER_MORALE':
      return ['REASSURE_PLAYER', 'ENCOURAGE_PLAYER', 'WARN_PLAYER', 'DISMISS_CONCERN', 'ARCHIVE'];
    case 'PLAYER_RAISE':
      return ['ACCEPT_RAISE', 'REJECT_RAISE', 'OPEN_NEGOTIATION', 'ARCHIVE'];
    case 'CONTRACT':
      return ['OPEN_NEGOTIATION', 'ARCHIVE'];
    case 'DISCIPLINE':
      return ['FINE_PLAYER', 'WARN_PLAYER', 'ENCOURAGE_PLAYER', 'DISMISS_CONCERN', 'ARCHIVE'];
    case 'TEAM_MORALE':
      return ['REASSURE_PLAYER', 'ENCOURAGE_PLAYER', 'WARN_PLAYER', 'ARCHIVE'];
    case 'PRESS':
    case 'NEWS':
    case 'FRIENDLY':
    case 'SOCIAL':
      return ['ARCHIVE'];
    default:
      return ['ARCHIVE'];
  }
}

function mapPromiseMessage(message: StoredInboxMessage): ManagerPlayerPromise | null {
  const metadata = getMetadataObject(message.metadata);
  const playerId = metadata.playerId;
  const dueMatchday = metadata.dueMatchday;
  const sourceMessageId = metadata.sourceMessageId;
  const baselineMatchesPlayed = metadata.baselineMatchesPlayed;
  const status = metadata.status;

  if (
    typeof playerId !== 'string' ||
    typeof baselineMatchesPlayed !== 'number' ||
    !isPromiseStatus(status)
  ) {
    return null;
  }

  return {
    baselineMatchesPlayed,
    clubId: message.clubId,
    createdAt: message.createdAt,
    dueMatchday: typeof dueMatchday === 'number' ? dueMatchday : null,
    id: message.id,
    playerId,
    promisedAt: message.createdAt,
    resolvedAt: message.resolvedAt,
    sourceMessageId: typeof sourceMessageId === 'string' ? sourceMessageId : null,
    status,
    updatedAt: message.updatedAt,
  };
}

function getMetadataObject(metadata: Prisma.JsonValue | null): Record<string, unknown> {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }

  return metadata as Record<string, unknown>;
}

function hasManagerResponse(metadata: Prisma.JsonValue | null) {
  const value = getMetadataObject(metadata).managerResponse;
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isPromiseStatus(value: unknown): value is ManagerPlayerPromiseStatus {
  return value === 'BROKEN_NOTIFIED' || value === 'KEPT_NOTIFIED' || value === 'PENDING';
}
