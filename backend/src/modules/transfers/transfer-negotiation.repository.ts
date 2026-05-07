import type { Prisma, PrismaClient } from '@prisma/client';

import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';
import { normalizePlayerRatings } from '../squad/player-rating-balance.js';
import { normalizePlayerValueMinor } from '../squad/player-valuation.js';
import { resolveTransferWindow } from './transfer-market.service.js';
import type {
  NegotiationClubRecord,
  NegotiationPlayerRecord,
  NegotiationStartContext,
  TransferNegotiationOfferRecord,
  TransferNegotiationRecord,
  TransferNegotiationRepository,
} from './transfer-negotiation.service.js';

const negotiationInclude = {
  buyerClub: {
    include: {
      division: {
        include: {
          season: true,
        },
      },
    },
  },
  exchangePlayer: {
    include: {
      club: true,
      contract: true,
    },
  },
  offers: {
    orderBy: {
      createdAt: 'asc',
    },
  },
  player: {
    include: {
      club: true,
      contract: true,
    },
  },
  sellerClub: {
    include: {
      division: {
        include: {
          season: true,
        },
      },
    },
  },
} satisfies Prisma.TransferNegotiationInclude;

const playerInclude = {
  club: true,
  contract: true,
} satisfies Prisma.PlayerInclude;

type NegotiationWithRelations = Prisma.TransferNegotiationGetPayload<{
  include: typeof negotiationInclude;
}>;

type PlayerWithRelations = Prisma.PlayerGetPayload<{
  include: typeof playerInclude;
}>;

export function createTransferNegotiationRepository(prisma: PrismaClient): TransferNegotiationRepository {
  return {
    async addOffer(negotiationId, offer) {
      const created = await prisma.transferNegotiationOffer.create({
        data: {
          acceptanceScore: offer.acceptanceScore,
          actor: offer.actor,
          cashAddonMinor: offer.cashAddonMinor,
          createdAt: offer.createdAt,
          decision: offer.decision,
          exchangePlayerId: offer.exchangePlayerId,
          message: offer.message,
          negotiationId,
          releaseClauseMinor: offer.releaseClauseMinor,
          role: offer.role,
          salaryMinor: offer.salaryMinor,
          signingBonusMinor: offer.signingBonusMinor,
          transferFeeMinor: offer.transferFeeMinor,
          years: offer.years,
        },
      });

      return mapOffer(created);
    },
    async createNegotiation(input) {
      const created = await prisma.transferNegotiation.create({
        data: {
          acceptedAt: input.acceptedAt,
          buyerClubId: input.buyerClubId,
          cashAddonMinor: input.cashAddonMinor,
          createdAt: input.createdAt,
          exchangePlayerId: input.exchangePlayerId,
          expiresAt: input.expiresAt,
          kind: input.kind,
          metadata: input.metadata as Prisma.InputJsonValue,
          patience: input.patience,
          playerId: input.playerId,
          releaseClauseMinor: input.releaseClauseMinor,
          responseDueAt: input.responseDueAt,
          role: input.role,
          round: input.round,
          salaryMinor: input.salaryMinor,
          seasonId: input.buyerClub.seasonId,
          sellerClubId: input.sellerClubId,
          signingBonusMinor: input.signingBonusMinor,
          stage: input.stage,
          status: input.status,
          transferFeeMinor: input.transferFeeMinor,
          updatedAt: input.updatedAt,
          years: input.years,
        },
        include: negotiationInclude,
      });

      return mapNegotiation(created);
    },
    async findNegotiationForUser(userId, negotiationId) {
      const negotiation = await prisma.transferNegotiation.findFirst({
        include: negotiationInclude,
        where: {
          id: negotiationId,
          OR: [
            {
              buyerClub: {
                ownerId: userId,
              },
            },
            {
              sellerClub: {
                ownerId: userId,
              },
            },
          ],
        },
      });

      return negotiation ? mapNegotiation(negotiation) : null;
    },
    async findNegotiationForSellerUser(userId, negotiationId) {
      const negotiation = await prisma.transferNegotiation.findFirst({
        include: negotiationInclude,
        where: {
          id: negotiationId,
          sellerClub: {
            kind: 'HUMAN',
            ownerId: userId,
          },
        },
      });

      return negotiation ? mapNegotiation(negotiation) : null;
    },
    async findStartContext(userId, playerId, exchangePlayerId) {
      const buyerClub = await prisma.club.findFirst({
        include: {
          division: {
            include: {
              season: true,
            },
          },
        },
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      if (!buyerClub) {
        return null;
      }

      const [targetPlayer, exchangePlayer] = await Promise.all([
        prisma.player.findUnique({
          include: playerInclude,
          where: {
            id: playerId,
          },
        }),
        exchangePlayerId
          ? prisma.player.findFirst({
              include: playerInclude,
              where: {
                clubId: buyerClub.id,
                id: exchangePlayerId,
              },
            })
          : Promise.resolve(null),
      ]);

      if (!targetPlayer) {
        return null;
      }
      if (
        targetPlayer.clubId &&
        targetPlayer.clubId !== buyerClub.id &&
        targetPlayer.club?.kind === 'HUMAN' &&
        !targetPlayer.isTransferListed
      ) {
        return null;
      }

      const divisionLevel = (buyerClub.division?.level ?? 'WILAYA') as DivisionLevelCode;
      const sellerClub = targetPlayer.clubId && targetPlayer.clubId !== buyerClub.id && targetPlayer.club
        ? mapClub(targetPlayer.club, null)
        : null;

      return {
        buyerClub: mapClub(buyerClub, buyerClub.division?.seasonId ?? null),
        exchangePlayer: exchangePlayer ? mapPlayer(exchangePlayer, divisionLevel) : null,
        player: mapPlayer(targetPlayer, divisionLevel),
        sellerClub,
      } satisfies NegotiationStartContext;
    },
    async listNegotiationsForUser(userId) {
      const negotiations = await prisma.transferNegotiation.findMany({
        include: negotiationInclude,
        orderBy: {
          updatedAt: 'desc',
        },
        where: {
          OR: [
            {
              buyerClub: {
                ownerId: userId,
              },
            },
            {
              sellerClub: {
                ownerId: userId,
              },
            },
          ],
        },
      });

      return negotiations.map(mapNegotiation);
    },
    async notifyNegotiationInbox(input) {
      await prisma.managerInboxMessage.upsert({
        create: {
          actionLabel: input.actionLabel ?? null,
          body: input.body,
          category: 'CONTRACT',
          clubId: input.clubId,
          createdAt: input.createdAt,
          fingerprint: input.fingerprint,
          generatedBy: 'TRANSFER_NEGOTIATION',
          metadata: input.metadata as Prisma.InputJsonValue,
          priority: input.priority,
          source: 'Marché des transferts',
          summary: input.summary,
          title: input.title,
          updatedAt: input.createdAt,
        },
        update: {
          actionLabel: input.actionLabel ?? null,
          body: input.body,
          metadata: input.metadata as Prisma.InputJsonValue,
          priority: input.priority,
          readAt: null,
          resolvedAt: null,
          summary: input.summary,
          title: input.title,
          updatedAt: input.createdAt,
        },
        where: {
          clubId_fingerprint: {
            clubId: input.clubId,
            fingerprint: input.fingerprint,
          },
        },
      });
    },
    async applyAcceptedNegotiation(negotiationId, now) {
      const updated = await prisma.$transaction(async (tx) => {
        const negotiation = await tx.transferNegotiation.findUnique({
          include: negotiationInclude,
          where: {
            id: negotiationId,
          },
        });
        if (!negotiation) {
          throw new Error(`Transfer negotiation ${negotiationId} was not found.`);
        }

        const currentMetadata = getMetadataObject(negotiation.metadata) ?? {};
        if (typeof currentMetadata.joinedAt === 'string') {
          return negotiation;
        }

        const window = negotiation.buyerClub.division?.season
          ? resolveTransferWindow(negotiation.buyerClub.division.season, now)
          : { isOpen: true, nextWindowOpensAt: now.toISOString() };
        if (negotiation.kind !== 'CONTRACT_RENEWAL' && !window.isOpen) {
          return tx.transferNegotiation.update({
            data: {
              metadata: {
                ...currentMetadata,
                arrivalMode: 'NEXT_WINDOW',
                joinsAt: window.nextWindowOpensAt,
              },
              updatedAt: now,
            },
            include: negotiationInclude,
            where: {
              id: negotiationId,
            },
          });
        }

        await applyAcceptedNegotiationEffects(tx, negotiation, now);
        return tx.transferNegotiation.update({
          data: {
            metadata: {
              ...currentMetadata,
              arrivalMode: 'IMMEDIATE',
              joinedAt: now.toISOString(),
            },
            updatedAt: now,
          },
          include: negotiationInclude,
          where: {
            id: negotiationId,
          },
        });
      });

      return mapNegotiation(updated);
    },
    async updateNegotiation(negotiationId, patch) {
      const data: Prisma.TransferNegotiationUpdateInput = {};

      if (patch.acceptedAt !== undefined) data.acceptedAt = patch.acceptedAt;
      if (patch.cashAddonMinor !== undefined) data.cashAddonMinor = patch.cashAddonMinor;
      if (patch.exchangePlayerId !== undefined) data.exchangePlayer = patch.exchangePlayerId ? { connect: { id: patch.exchangePlayerId } } : { disconnect: true };
      if (patch.expiresAt !== undefined) data.expiresAt = patch.expiresAt;
      if (patch.metadata !== undefined) data.metadata = patch.metadata as Prisma.InputJsonValue;
      if (patch.patience !== undefined) data.patience = patch.patience;
      if (patch.releaseClauseMinor !== undefined) data.releaseClauseMinor = patch.releaseClauseMinor;
      if (patch.responseDueAt !== undefined) data.responseDueAt = patch.responseDueAt;
      if (patch.role !== undefined) data.role = patch.role;
      if (patch.round !== undefined) data.round = patch.round;
      if (patch.salaryMinor !== undefined) data.salaryMinor = patch.salaryMinor;
      if (patch.signingBonusMinor !== undefined) data.signingBonusMinor = patch.signingBonusMinor;
      if (patch.stage !== undefined) data.stage = patch.stage;
      if (patch.status !== undefined) data.status = patch.status;
      if (patch.transferFeeMinor !== undefined) data.transferFeeMinor = patch.transferFeeMinor;
      if (patch.updatedAt !== undefined) data.updatedAt = patch.updatedAt;
      if (patch.years !== undefined) data.years = patch.years;

      const updated = await prisma.transferNegotiation.update({
        data,
        include: negotiationInclude,
        where: {
          id: negotiationId,
        },
      });

      return mapNegotiation(updated);
    },
  };
}

type TransactionClient = Prisma.TransactionClient;

async function applyAcceptedNegotiationEffects(
  tx: TransactionClient,
  negotiation: NegotiationWithRelations,
  now: Date,
) {
  const contract = {
    expiresAt: addYears(now, negotiation.years ?? 3),
    releaseClauseMinor: negotiation.releaseClauseMinor,
    salaryMinor: negotiation.salaryMinor ?? negotiation.player.contract?.salaryMinor ?? 0,
    valueMinor: negotiation.player.contract?.valueMinor ?? negotiation.transferFeeMinor,
  };

  if (negotiation.kind === 'CONTRACT_RENEWAL') {
    await tx.player.update({
      data: {
        contract: {
          upsert: {
            create: contract,
            update: contract,
          },
        },
      },
      where: {
        id: negotiation.playerId,
      },
    });
    return;
  }

  await detachPlayerFromClubControls(tx, negotiation.playerId);
  if (negotiation.exchangePlayerId) {
    await detachPlayerFromClubControls(tx, negotiation.exchangePlayerId);
  }

  const transferFeeMinor = Math.max(0, negotiation.transferFeeMinor + negotiation.cashAddonMinor);
  if (negotiation.kind === 'TRANSFER' && transferFeeMinor > 0) {
    await tx.club.update({
      data: {
        budgetMinor: {
          decrement: transferFeeMinor,
        },
      },
      where: {
        id: negotiation.buyerClubId,
      },
    });
    if (negotiation.sellerClubId) {
      await tx.club.update({
        data: {
          budgetMinor: {
            increment: transferFeeMinor,
          },
        },
        where: {
          id: negotiation.sellerClubId,
        },
      });
    }
  }

  await tx.player.update({
    data: {
      askingPriceMinor: null,
      clubId: negotiation.buyerClubId,
      isTransferListed: false,
      jerseyNumber: null,
      transferListedAt: null,
      contract: {
        upsert: {
          create: contract,
          update: contract,
        },
      },
    },
    where: {
      id: negotiation.playerId,
    },
  });

  if (negotiation.exchangePlayerId && negotiation.sellerClubId) {
    await tx.player.update({
      data: {
        askingPriceMinor: null,
        clubId: negotiation.sellerClubId,
        isTransferListed: false,
        jerseyNumber: null,
        transferListedAt: null,
      },
      where: {
        id: negotiation.exchangePlayerId,
      },
    });
  }
}

async function detachPlayerFromClubControls(tx: TransactionClient, playerId: string) {
  await tx.tacticSlot.updateMany({
    data: {
      playerId: null,
    },
    where: {
      playerId,
    },
  });
  await tx.tacticPlayerInstruction.deleteMany({
    where: {
      playerId,
    },
  });
  await tx.clubPlayerRoles.updateMany({ data: { captainId: null }, where: { captainId: playerId } });
  await tx.clubPlayerRoles.updateMany({ data: { leftCornerTakerId: null }, where: { leftCornerTakerId: playerId } });
  await tx.clubPlayerRoles.updateMany({ data: { longFreeKickTakerId: null }, where: { longFreeKickTakerId: playerId } });
  await tx.clubPlayerRoles.updateMany({ data: { penaltyTakerId: null }, where: { penaltyTakerId: playerId } });
  await tx.clubPlayerRoles.updateMany({ data: { rightCornerTakerId: null }, where: { rightCornerTakerId: playerId } });
  await tx.clubPlayerRoles.updateMany({ data: { shortFreeKickTakerId: null }, where: { shortFreeKickTakerId: playerId } });
}

function addYears(date: Date, years: number) {
  const next = new Date(date);
  next.setFullYear(next.getFullYear() + years);
  return next;
}

function mapNegotiation(negotiation: NegotiationWithRelations): TransferNegotiationRecord {
  const divisionLevel = (negotiation.buyerClub.division?.level ?? 'WILAYA') as DivisionLevelCode;

  return {
    acceptedAt: negotiation.acceptedAt,
    buyerClub: mapClub(negotiation.buyerClub, negotiation.buyerClub.division?.seasonId ?? null),
    buyerClubId: negotiation.buyerClubId,
    cashAddonMinor: negotiation.cashAddonMinor,
    createdAt: negotiation.createdAt,
    exchangePlayer: negotiation.exchangePlayer ? mapPlayer(negotiation.exchangePlayer, divisionLevel) : null,
    exchangePlayerId: negotiation.exchangePlayerId,
    expiresAt: negotiation.expiresAt,
    id: negotiation.id,
    kind: negotiation.kind,
    metadata: getMetadataObject(negotiation.metadata),
    offers: negotiation.offers.map(mapOffer),
    patience: negotiation.patience,
    player: mapPlayer(negotiation.player, divisionLevel),
    playerId: negotiation.playerId,
    releaseClauseMinor: negotiation.releaseClauseMinor,
    responseDueAt: negotiation.responseDueAt,
    role: negotiation.role,
    round: negotiation.round,
    salaryMinor: negotiation.salaryMinor,
    sellerClub: negotiation.sellerClub ? mapClub(negotiation.sellerClub, negotiation.sellerClub.division?.seasonId ?? null) : null,
    sellerClubId: negotiation.sellerClubId,
    signingBonusMinor: negotiation.signingBonusMinor,
    stage: negotiation.stage,
    status: negotiation.status,
    transferFeeMinor: negotiation.transferFeeMinor,
    updatedAt: negotiation.updatedAt,
    years: negotiation.years,
  };
}

function mapOffer(offer: {
  acceptanceScore: number | null;
  actor: string;
  cashAddonMinor: number;
  createdAt: Date;
  decision: string;
  exchangePlayerId: string | null;
  id: string;
  message: string;
  releaseClauseMinor: number | null;
  role: string | null;
  salaryMinor: number | null;
  signingBonusMinor: number;
  transferFeeMinor: number;
  years: number | null;
}): TransferNegotiationOfferRecord {
  return {
    acceptanceScore: offer.acceptanceScore,
    actor: offer.actor as TransferNegotiationOfferRecord['actor'],
    cashAddonMinor: offer.cashAddonMinor,
    createdAt: offer.createdAt,
    decision: offer.decision as TransferNegotiationOfferRecord['decision'],
    exchangePlayerId: offer.exchangePlayerId,
    id: offer.id,
    message: offer.message,
    releaseClauseMinor: offer.releaseClauseMinor,
    role: offer.role as TransferNegotiationOfferRecord['role'],
    salaryMinor: offer.salaryMinor,
    signingBonusMinor: offer.signingBonusMinor,
    transferFeeMinor: offer.transferFeeMinor,
    years: offer.years,
  };
}

function mapClub(
  club: {
    budgetMinor: number;
    id: string;
    kind: string;
    name: string;
    reputation: number;
    squadStrength: number;
  },
  seasonId: string | null,
): NegotiationClubRecord {
  return {
    budgetMinor: club.budgetMinor,
    id: club.id,
    kind: club.kind as NegotiationClubRecord['kind'],
    name: club.name,
    reputation: club.reputation,
    seasonId,
    squadStrength: club.squadStrength,
  };
}

function mapPlayer(player: PlayerWithRelations, divisionLevel: DivisionLevelCode): NegotiationPlayerRecord {
  const ratings = normalizePlayerRatings({
    divisionLevel,
    overallCurrent: player.overallCurrent,
    potential: player.potential,
  });
  const marketValueMinor = normalizePlayerValueMinor({
    age: player.age,
    currentValueMinor: player.contract?.valueMinor,
    divisionLevel,
    overallCurrent: ratings.overallCurrent,
    potential: ratings.potential,
  });

  return {
    age: player.age,
    clubId: player.clubId,
    clubKind: (player.club?.kind ?? null) as NegotiationPlayerRecord['clubKind'],
    clubName: player.club?.name ?? null,
    currentSalaryMinor: player.contract?.salaryMinor ?? null,
    displayName: player.displayName,
    id: player.id,
    marketValueMinor,
    morale: player.morale,
    overall: ratings.overallCurrent,
    personality: player.personality,
    position: player.position,
    potential: ratings.potential,
  };
}

function getMetadataObject(metadata: Prisma.JsonValue | null): Record<string, unknown> | null {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return null;
  }

  return metadata as Record<string, unknown>;
}
