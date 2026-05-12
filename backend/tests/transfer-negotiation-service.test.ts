import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import {
  TransferNegotiationService,
  type NegotiationOfferInput,
  type TransferNegotiationRecord,
  type TransferNegotiationRepository,
} from '../src/modules/transfers/transfer-negotiation.service.js';

describe('TransferNegotiationService', () => {
  it('keeps a fair free-agent negotiation pending until the player response due date', async () => {
    const repository = createMemoryNegotiationRepository();
    let now = new Date('2026-05-06T10:00:00.000Z');
    const service = new TransferNegotiationService(repository, () => now);

    const created = await service.createNegotiation('manager-1', {
      playerId: 'free-1',
      terms: {
        releaseClauseMinor: 2_800_000,
        role: 'IMPORTANT',
        salaryMinor: 210_000,
        signingBonusMinor: 160_000,
        years: 3,
      },
    });

    assert.equal(created.negotiation.kind, 'FREE_AGENT');
    assert.equal(created.negotiation.status, 'WAITING_PLAYER');
    assert.equal(created.negotiation.stage, 'PLAYER');
    assert.ok(created.negotiation.responseDueAt);
    assert.equal(created.timeline.some((item) => item.actor === 'PLAYER_AGENT'), false);
    assert.deepEqual(repository.appliedNegotiationIds, []);

    now = new Date(created.negotiation.responseDueAt!);
    const advanced = await service.getNegotiation('manager-1', created.negotiation.id);

    assert.equal(advanced.negotiation.status, 'ACCEPTED');
    assert.equal(advanced.negotiation.stage, 'COMPLETED');
    assert.equal(advanced.timeline.at(-1)?.actor, 'PLAYER_AGENT');
    assert.equal(advanced.timeline.at(-1)?.decision, 'ACCEPT');
    assert.deepEqual(repository.appliedNegotiationIds, [created.negotiation.id]);
  });

  it('keeps a bot-club transfer pending until the response due date then counters a low fee', async () => {
    const repository = createMemoryNegotiationRepository();
    let now = new Date('2026-05-06T10:00:00.000Z');
    const service = new TransferNegotiationService(repository, () => now);

    const created = await service.createNegotiation('manager-1', {
      playerId: 'listed-1',
      terms: {
        releaseClauseMinor: 3_600_000,
        role: 'IMPORTANT',
        salaryMinor: 220_000,
        signingBonusMinor: 120_000,
        transferFeeMinor: 1_100_000,
        years: 3,
      },
    });

    assert.equal(created.negotiation.kind, 'TRANSFER');
    assert.equal(created.negotiation.status, 'WAITING_CLUB');
    assert.equal(created.negotiation.stage, 'CLUB');
    assert.equal(created.timeline.length, 1);

    now = new Date(created.negotiation.responseDueAt!);
    const advanced = await service.getNegotiation('manager-1', created.negotiation.id);

    assert.equal(advanced.negotiation.status, 'CLUB_COUNTERED');
    assert.equal(advanced.negotiation.stage, 'CLUB');
    assert.equal(advanced.timeline.at(-1)?.actor, 'SELLER_CLUB');
    assert.equal(advanced.timeline.at(-1)?.decision, 'COUNTER');
    assert.ok((advanced.timeline.at(-1)?.transferFeeMinor ?? 0) > 1_100_000);
  });

  it('opens the player negotiation only after the selling club accepts a transfer and waits for buyer terms', async () => {
    const repository = createMemoryNegotiationRepository();
    let now = new Date('2026-05-06T10:00:00.000Z');
    const service = new TransferNegotiationService(repository, () => now);

    const created = await service.createNegotiation('manager-1', {
      playerId: 'listed-1',
      terms: {
        releaseClauseMinor: 3_900_000,
        role: 'IMPORTANT',
        salaryMinor: 230_000,
        signingBonusMinor: 170_000,
        transferFeeMinor: 2_650_000,
        years: 3,
      },
    });

    now = new Date(created.negotiation.responseDueAt!);
    const advanced = await service.getNegotiation('manager-1', created.negotiation.id);

    assert.equal(advanced.timeline.some((item) => item.actor === 'SELLER_CLUB' && item.decision === 'ACCEPT'), true);
    assert.equal(advanced.negotiation.stage, 'PLAYER');
    assert.equal(advanced.negotiation.status, 'PLAYER_COUNTERED');
    assert.equal(advanced.negotiation.responseDueAt, null);
    assert.equal(advanced.timeline.some((item) => item.actor === 'PLAYER_AGENT'), false);

    const waitingPlayer = await service.sendOffer('manager-1', created.negotiation.id, {
      releaseClauseMinor: 4_200_000,
      role: 'IMPORTANT',
      salaryMinor: 260_000,
      signingBonusMinor: 180_000,
      years: 3,
    });

    assert.equal(waitingPlayer.negotiation.status, 'WAITING_PLAYER');
    assert.ok(waitingPlayer.negotiation.responseDueAt);

    now = new Date(waitingPlayer.negotiation.responseDueAt!);
    const playerResponse = await service.getNegotiation('manager-1', created.negotiation.id);

    assert.equal(playerResponse.timeline.some((item) => item.actor === 'PLAYER_AGENT'), true);
    assert.equal(['ACCEPTED', 'PLAYER_COUNTERED', 'REJECTED'].includes(playerResponse.negotiation.status), true);
  });

  it('notifies a human seller club when a transfer offer is created', async () => {
    const repository = createMemoryNegotiationRepository();
    const service = new TransferNegotiationService(repository, () => new Date('2026-05-06T10:00:00.000Z'));

    const created = await service.createNegotiation('manager-1', {
      playerId: 'human-listed-1',
      terms: {
        releaseClauseMinor: 4_200_000,
        role: 'IMPORTANT',
        salaryMinor: 240_000,
        signingBonusMinor: 180_000,
        transferFeeMinor: 2_700_000,
        years: 3,
      },
    });

    assert.equal(created.negotiation.status, 'WAITING_CLUB');
    const sellerNotification = repository.notifications.find((message) => message.clubId === 'human-seller');
    assert.ok(sellerNotification);
    assert.equal(sellerNotification.metadata.negotiationId, created.negotiation.id);
    assert.match(sellerNotification.title, /Offre reçue/);
  });

  it('notifies the buyer manager when a negotiation starts', async () => {
    const repository = createMemoryNegotiationRepository();
    const service = new TransferNegotiationService(repository, () => new Date('2026-05-06T10:00:00.000Z'));

    const created = await service.createNegotiation('manager-1', {
      playerId: 'free-1',
      terms: {
        releaseClauseMinor: 2_800_000,
        role: 'IMPORTANT',
        salaryMinor: 210_000,
        signingBonusMinor: 160_000,
        years: 3,
      },
    });

    assert.equal(created.negotiation.status, 'WAITING_PLAYER');
    assert.equal(repository.notifications.some((message) => message.clubId === 'club-1' && /Négociation lancée/.test(message.title)), true);
    assert.equal(repository.notifications.some((message) => message.clubId === 'club-1' && /Accord trouvé/.test(message.title)), false);
  });

  it('blocks a second active or accepted negotiation for the same player', async () => {
    const repository = createMemoryNegotiationRepository();
    const service = new TransferNegotiationService(repository, () => new Date('2026-05-06T10:00:00.000Z'));

    await service.createNegotiation('manager-1', {
      playerId: 'listed-1',
      terms: {
        transferFeeMinor: 1_100_000,
      },
    });

    await assert.rejects(
      () => service.createNegotiation('manager-1', {
        playerId: 'listed-1',
        terms: {
          transferFeeMinor: 1_300_000,
        },
      }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.statusCode, 409);
        assert.equal(error.code, 'NEGOTIATION_ALREADY_EXISTS');
        return true;
      },
    );
  });

  it('lets a human seller counter an offer and notifies the buyer club', async () => {
    const repository = createMemoryNegotiationRepository();
    const service = new TransferNegotiationService(repository, () => new Date('2026-05-06T10:00:00.000Z'));

    const created = await service.createNegotiation('manager-1', {
      playerId: 'human-listed-1',
      terms: {
        transferFeeMinor: 2_100_000,
      },
    });

    const countered = await service.respondAsSellerClub('seller-manager', created.negotiation.id, {
      decision: 'COUNTER',
      terms: {
        transferFeeMinor: 3_000_000,
      },
    });

    assert.equal(countered.negotiation.status, 'CLUB_COUNTERED');
    assert.equal(countered.negotiation.transferFeeMinor, 3_000_000);
    assert.equal(countered.timeline.at(-1)?.actor, 'SELLER_CLUB');
    assert.equal(countered.timeline.at(-1)?.decision, 'COUNTER');
    assert.equal(repository.notifications.at(-1)?.clubId, 'club-1');
    assert.equal(repository.notifications.at(-1)?.metadata.negotiationId, created.negotiation.id);
    assert.match(repository.notifications.at(-1)?.title ?? '', /Contre-proposition/);
  });

  it('blocks a human seller from acting again after sending a counter offer', async () => {
    const repository = createMemoryNegotiationRepository();
    const service = new TransferNegotiationService(repository, () => new Date('2026-05-06T10:00:00.000Z'));

    const created = await service.createNegotiation('manager-1', {
      playerId: 'human-listed-1',
      terms: {
        transferFeeMinor: 2_100_000,
      },
    });

    await service.respondAsSellerClub('seller-manager', created.negotiation.id, {
      decision: 'COUNTER',
      terms: {
        transferFeeMinor: 3_000_000,
      },
    });

    await assert.rejects(
      () => service.respondAsSellerClub('seller-manager', created.negotiation.id, {
        decision: 'COUNTER',
        terms: {
          transferFeeMinor: 3_400_000,
        },
      }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.statusCode, 409);
        assert.equal(error.code, 'NEGOTIATION_WAITING_RESPONSE');
        return true;
      },
    );
  });

  it('keeps the seller sale visible in history while the buyer negotiates with the player', async () => {
    const repository = createMemoryNegotiationRepository();
    const service = new TransferNegotiationService(repository, () => new Date('2026-05-06T10:00:00.000Z'));

    const created = await service.createNegotiation('manager-1', {
      playerId: 'human-listed-1',
      terms: {
        transferFeeMinor: 2_700_000,
      },
    });

    const playerStage = await service.respondAsSellerClub('seller-manager', created.negotiation.id, {
      decision: 'ACCEPT',
    });

    assert.equal(playerStage.negotiation.stage, 'PLAYER');
    assert.equal(playerStage.negotiation.status, 'PLAYER_COUNTERED');

    const buyerNegotiations = await service.listNegotiations('manager-1');
    const sellerNegotiations = await service.listNegotiations('seller-manager');

    assert.equal(buyerNegotiations.some((item) => item.negotiation.id === created.negotiation.id), true);
    assert.equal(sellerNegotiations.some((item) => item.negotiation.id === created.negotiation.id), true);

    await assert.rejects(
      () => service.getNegotiation('seller-manager', created.negotiation.id),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.statusCode, 404);
        assert.equal(error.code, 'NEGOTIATION_NOT_FOUND');
        return true;
      },
    );

    const waitingPlayer = await service.sendOffer('manager-1', created.negotiation.id, {
      releaseClauseMinor: 4_400_000,
      role: 'IMPORTANT',
      salaryMinor: 270_000,
      signingBonusMinor: 190_000,
      years: 3,
    });

    assert.equal(waitingPlayer.negotiation.status, 'WAITING_PLAYER');
    assert.ok(waitingPlayer.negotiation.responseDueAt);

    const sellerWaitingHistory = await service.listNegotiations('seller-manager');
    const sellerSale = sellerWaitingHistory.find((item) => item.negotiation.id === created.negotiation.id);
    assert.ok(sellerSale);
    assert.equal(sellerSale.negotiation.stage, 'PLAYER');
    assert.equal(sellerSale.negotiation.status, 'WAITING_PLAYER');
  });

  it('renews an existing squad player through delayed player negotiation only', async () => {
    const repository = createMemoryNegotiationRepository();
    let now = new Date('2026-05-06T10:00:00.000Z');
    const service = new TransferNegotiationService(repository, () => now);

    const created = await service.createNegotiation('manager-1', {
      playerId: 'own-1',
      terms: {
        releaseClauseMinor: 1_500_000,
        role: 'ROTATION',
        salaryMinor: 90_000,
        signingBonusMinor: 20_000,
        years: 2,
      },
    });

    assert.equal(created.negotiation.kind, 'CONTRACT_RENEWAL');
    assert.equal(created.negotiation.stage, 'PLAYER');
    assert.equal(created.negotiation.status, 'WAITING_PLAYER');
    assert.ok(created.negotiation.responseDueAt);
    assert.equal(created.timeline.some((item) => item.actor === 'PLAYER_AGENT'), false);

    now = new Date(created.negotiation.responseDueAt!);
    const advanced = await service.getNegotiation('manager-1', created.negotiation.id);

    assert.equal(advanced.negotiation.status, 'PLAYER_COUNTERED');
    assert.equal(advanced.timeline.at(-1)?.actor, 'PLAYER_AGENT');
  });

  it('applies accepted squad player renewal terms after the player response delay', async () => {
    const repository = createMemoryNegotiationRepository();
    let now = new Date('2026-05-06T10:00:00.000Z');
    const service = new TransferNegotiationService(repository, () => now);

    const created = await service.createNegotiation('manager-1', {
      playerId: 'own-1',
      terms: {
        releaseClauseMinor: 4_800_000,
        role: 'IMPORTANT',
        salaryMinor: 360_000,
        signingBonusMinor: 350_000,
        years: 4,
      },
    });

    assert.equal(created.negotiation.kind, 'CONTRACT_RENEWAL');
    assert.equal(created.negotiation.status, 'WAITING_PLAYER');
    assert.deepEqual(repository.appliedRenewals, []);

    now = new Date(created.negotiation.responseDueAt!);
    const accepted = await service.getNegotiation('manager-1', created.negotiation.id);

    assert.equal(accepted.negotiation.status, 'ACCEPTED');
    assert.deepEqual(repository.appliedRenewals, [
      {
        playerId: 'own-1',
        releaseClauseMinor: 4_800_000,
        salaryMinor: 360_000,
        years: 4,
      },
    ]);
  });
});

type MemoryNegotiationRepository = TransferNegotiationRepository & {
  appliedNegotiationIds: string[];
  appliedRenewals: Array<{
    playerId: string;
    releaseClauseMinor: number | null;
    salaryMinor: number | null;
    years: number | null;
  }>;
  notifications: Array<{
    body: string;
    clubId: string;
    metadata: Record<string, unknown>;
    priority: string;
    summary: string;
    title: string;
  }>;
};

function createMemoryNegotiationRepository(): MemoryNegotiationRepository {
  const negotiations = new Map<string, TransferNegotiationRecord>();
  const appliedNegotiationIds: string[] = [];
  const appliedRenewals: MemoryNegotiationRepository['appliedRenewals'] = [];
  const notifications: MemoryNegotiationRepository['notifications'] = [];
  let idCounter = 1;

  return {
    async addOffer(negotiationId, offer) {
      const negotiation = negotiations.get(negotiationId);
      assert.ok(negotiation);
      negotiation.offers.push({
        ...offer,
        id: `offer-${negotiation.offers.length + 1}`,
      });
      return negotiation.offers.at(-1)!;
    },
    async createNegotiation(input) {
      const negotiation: TransferNegotiationRecord = {
        ...input,
        id: `neg-${idCounter++}`,
        offers: [],
      };
      negotiations.set(negotiation.id, negotiation);
      return negotiation;
    },
    async findNegotiationForUser(userId, negotiationId) {
      const negotiation = negotiations.get(negotiationId) ?? null;
      if (!negotiation) return null;
      if (userId === 'manager-1' && negotiation.buyerClubId === 'club-1') return negotiation;
      if (userId === 'seller-manager' && negotiation.sellerClubId === 'human-seller' && negotiation.stage !== 'PLAYER') return negotiation;
      return null;
    },
    async findNegotiationForSellerUser(userId, negotiationId) {
      const negotiation = negotiations.get(negotiationId) ?? null;
      if (!negotiation) return null;
      if (userId === 'seller-manager' && negotiation.sellerClubId === 'human-seller') return negotiation;
      return null;
    },
    async findStartContext(userId, playerId, exchangePlayerId) {
      assert.equal(userId, 'manager-1');
      const buyerClub = {
        budgetMinor: 24_000_000,
        id: 'club-1',
        kind: 'HUMAN' as const,
        name: 'Bejaia FC',
        reputation: 24,
        seasonId: 'season-1',
        squadStrength: 58,
      };
      const players = {
        'free-1': player('free-1', null, null, null, 60, 68, 'PROFESSIONAL', 2_200_000, 150_000),
        'human-listed-1': player('human-listed-1', 'human-seller', 'RC Human', 'HUMAN', 64, 72, 'PROFESSIONAL', 2_600_000, 190_000),
        'listed-1': player('listed-1', 'bot-1', 'NC Bordj', 'BOT', 62, 70, 'AMBITIOUS', 2_400_000, 160_000),
        'own-1': player('own-1', 'club-1', 'Bejaia FC', 'HUMAN', 58, 76, 'AMBITIOUS', 1_900_000, 120_000),
      };
      const exchangePlayers = {
        'own-2': player('own-2', 'club-1', 'Bejaia FC', 'HUMAN', 59, 65, 'PROFESSIONAL', 1_100_000, 110_000),
      };
      const targetPlayer = players[playerId as keyof typeof players] ?? null;
      const exchangePlayer = exchangePlayerId ? exchangePlayers[exchangePlayerId as keyof typeof exchangePlayers] ?? null : null;

      if (!targetPlayer) return null;

      return {
        buyerClub,
        exchangePlayer,
        player: targetPlayer,
        sellerClub: targetPlayer.clubId && targetPlayer.clubId !== buyerClub.id
          ? {
              budgetMinor: 12_000_000,
              id: targetPlayer.clubId,
              kind: targetPlayer.clubKind ?? 'BOT',
              name: targetPlayer.clubName ?? 'Club vendeur',
              reputation: 22,
              seasonId: 'season-1',
              squadStrength: 58,
            }
          : null,
      };
    },
    async listNegotiationsForUser(userId) {
      if (userId === 'seller-manager') {
        return Array.from(negotiations.values()).filter((negotiation) => negotiation.sellerClubId === 'human-seller');
      }
      return Array.from(negotiations.values()).filter((negotiation) => negotiation.buyerClubId === 'club-1');
    },
    async findBlockingNegotiationForPlayer(userId, playerId) {
      const userNegotiations = userId === 'seller-manager'
        ? Array.from(negotiations.values()).filter((negotiation) => negotiation.sellerClubId === 'human-seller')
        : Array.from(negotiations.values()).filter((negotiation) => negotiation.buyerClubId === 'club-1');
      return userNegotiations.find((negotiation) => negotiation.playerId === playerId && ['ACCEPTED', 'CLUB_COUNTERED', 'PLAYER_COUNTERED', 'WAITING_CLUB', 'WAITING_PLAYER'].includes(negotiation.status)) ?? null;
    },
    async notifyNegotiationInbox(input) {
      notifications.push(input);
    },
    appliedNegotiationIds,
    appliedRenewals,
    async applyAcceptedNegotiation(negotiationId, now) {
      const negotiation = negotiations.get(negotiationId);
      assert.ok(negotiation);
      appliedNegotiationIds.push(negotiationId);
      if (negotiation.kind === 'CONTRACT_RENEWAL') {
        appliedRenewals.push({
          playerId: negotiation.playerId,
          releaseClauseMinor: negotiation.releaseClauseMinor,
          salaryMinor: negotiation.salaryMinor,
          years: negotiation.years,
        });
      }
      negotiation.metadata = {
        ...(negotiation.metadata ?? {}),
        joinedAt: now.toISOString(),
      };
      return negotiation;
    },
    notifications,
    async updateNegotiation(negotiationId, patch) {
      const negotiation = negotiations.get(negotiationId);
      assert.ok(negotiation);
      Object.assign(negotiation, patch);
      return negotiation;
    },
  };
}

function player(
  id: string,
  clubId: string | null,
  clubName: string | null,
  clubKind: 'BOT' | 'HUMAN' | null,
  overall: number,
  potential: number,
  personality: string,
  marketValueMinor: number,
  currentSalaryMinor: number,
) {
  return {
    age: 23,
    clubId,
    clubKind,
    clubName,
    currentSalaryMinor,
    displayName: id === 'listed-1' ? 'Fares Bellil' : id === 'human-listed-1' ? 'Walid Mansouri' : id === 'own-1' ? 'Yanis Haddad' : 'Nadir Aouali',
    id,
    marketValueMinor,
    morale: 72,
    overall,
    personality,
    position: 'CM' as const,
    potential,
  };
}
