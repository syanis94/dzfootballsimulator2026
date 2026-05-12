import { AppError } from '../../http/app-error.js';
import {
  evaluateBotClubTransferOffer,
  evaluatePlayerContractOffer,
  estimateClubAskingPriceMinor,
  estimateExpectedSalaryMinor,
  type ClubTransferOfferTerms,
  type ContractOfferTerms,
  type NegotiationPersonality,
  type NegotiationPlayerProfile,
  type NegotiationRole,
} from './transfer-negotiation-ai.js';

const hourMs = 60 * 60 * 1000;

export type TransferNegotiationKind = 'CONTRACT_RENEWAL' | 'FREE_AGENT' | 'TRANSFER';
export type TransferNegotiationStage = 'CLUB' | 'COMPLETED' | 'PLAYER';
export type TransferNegotiationStatus =
  | 'ACCEPTED'
  | 'CANCELLED'
  | 'CLUB_COUNTERED'
  | 'EXPIRED'
  | 'PLAYER_COUNTERED'
  | 'REJECTED'
  | 'WAITING_CLUB'
  | 'WAITING_PLAYER';
export type TransferNegotiationActor = 'BUYER_MANAGER' | 'PLAYER_AGENT' | 'SELLER_CLUB' | 'SYSTEM';
export type TransferNegotiationDecision = 'ACCEPT' | 'CANCEL' | 'COUNTER' | 'OFFER' | 'REJECT' | 'WALK_AWAY';

export type NegotiationClubRecord = {
  budgetMinor: number;
  id: string;
  kind: 'BOT' | 'HUMAN';
  name: string;
  reputation: number;
  seasonId: string | null;
  squadStrength: number;
};

export type NegotiationPlayerRecord = NegotiationPlayerProfile & {
  clubId: string | null;
  clubKind: 'BOT' | 'HUMAN' | null;
  clubName: string | null;
  displayName: string;
  id: string;
  position: string;
};

export type NegotiationStartContext = {
  buyerClub: NegotiationClubRecord;
  exchangePlayer: NegotiationPlayerRecord | null;
  player: NegotiationPlayerRecord;
  sellerClub: NegotiationClubRecord | null;
};

export type NegotiationOfferInput = {
  cashAddonMinor?: number;
  exchangePlayerId?: string | null;
  releaseClauseMinor?: number | null;
  role?: NegotiationRole;
  salaryMinor?: number;
  signingBonusMinor?: number;
  transferFeeMinor?: number;
  years?: number;
};

export type SellerNegotiationResponseInput = {
  decision: 'ACCEPT' | 'COUNTER' | 'REJECT';
  terms?: NegotiationOfferInput;
};

export type NegotiationInboxNotificationInput = {
  actionLabel?: string;
  body: string;
  clubId: string;
  createdAt: Date;
  fingerprint: string;
  metadata: Record<string, unknown>;
  priority: 'HIGH' | 'LOW' | 'MEDIUM';
  summary: string;
  title: string;
};

export type TransferNegotiationOfferRecord = {
  acceptanceScore: number | null;
  actor: TransferNegotiationActor;
  cashAddonMinor: number;
  createdAt: Date;
  decision: TransferNegotiationDecision;
  exchangePlayerId: string | null;
  id: string;
  message: string;
  releaseClauseMinor: number | null;
  role: NegotiationRole | null;
  salaryMinor: number | null;
  signingBonusMinor: number;
  transferFeeMinor: number;
  years: number | null;
};

export type TransferNegotiationRecord = {
  acceptedAt: Date | null;
  buyerClub: NegotiationClubRecord;
  buyerClubId: string;
  cashAddonMinor: number;
  createdAt: Date;
  exchangePlayer: NegotiationPlayerRecord | null;
  exchangePlayerId: string | null;
  expiresAt: Date | null;
  id: string;
  kind: TransferNegotiationKind;
  metadata: Record<string, unknown> | null;
  offers: TransferNegotiationOfferRecord[];
  patience: number;
  player: NegotiationPlayerRecord;
  playerId: string;
  releaseClauseMinor: number | null;
  responseDueAt: Date | null;
  role: NegotiationRole | null;
  round: number;
  salaryMinor: number | null;
  sellerClub: NegotiationClubRecord | null;
  sellerClubId: string | null;
  signingBonusMinor: number;
  stage: TransferNegotiationStage;
  status: TransferNegotiationStatus;
  transferFeeMinor: number;
  updatedAt: Date;
  years: number | null;
};

export type TransferNegotiationView = {
  negotiation: Omit<TransferNegotiationRecord, 'acceptedAt' | 'createdAt' | 'expiresAt' | 'offers' | 'responseDueAt' | 'updatedAt'> & {
    responseDueAt: string | null;
    updatedAt: string;
    createdAt: string;
    acceptedAt: string | null;
    expiresAt: string | null;
  };
  timeline: Array<Omit<TransferNegotiationOfferRecord, 'createdAt'> & { createdAt: string }>;
};

export type TransferNegotiationRepository = {
  addOffer: (
    negotiationId: string,
    offer: Omit<TransferNegotiationOfferRecord, 'id'>,
  ) => Promise<TransferNegotiationOfferRecord>;
  createNegotiation: (input: Omit<TransferNegotiationRecord, 'id' | 'offers'>) => Promise<TransferNegotiationRecord>;
  findNegotiationForUser: (userId: string, negotiationId: string) => Promise<TransferNegotiationRecord | null>;
  findNegotiationForSellerUser: (userId: string, negotiationId: string) => Promise<TransferNegotiationRecord | null>;
  findStartContext: (
    userId: string,
    playerId: string,
    exchangePlayerId?: string | null,
  ) => Promise<NegotiationStartContext | null>;
  findBlockingNegotiationForPlayer: (userId: string, playerId: string) => Promise<TransferNegotiationRecord | null>;
  listNegotiationsForUser: (userId: string) => Promise<TransferNegotiationRecord[]>;
  notifyNegotiationInbox: (input: NegotiationInboxNotificationInput) => Promise<void>;
  applyAcceptedNegotiation?: (negotiationId: string, now: Date) => Promise<TransferNegotiationRecord>;
  updateNegotiation: (
    negotiationId: string,
    patch: Partial<Omit<TransferNegotiationRecord, 'id' | 'offers'>>,
  ) => Promise<TransferNegotiationRecord>;
};

export class TransferNegotiationService {
  constructor(
    private readonly repository: TransferNegotiationRepository,
    private readonly nowProvider: () => Date = () => new Date(),
  ) {}

  async createNegotiation(userId: string, input: { playerId: string; terms: NegotiationOfferInput }) {
    const context = await this.repository.findStartContext(userId, input.playerId, input.terms.exchangePlayerId);
    if (!context) {
      throw new AppError('Joueur introuvable pour lancer la négociation.', 404, 'NEGOTIATION_PLAYER_NOT_FOUND');
    }

    const kind = resolveNegotiationKind(context);
    validateNegotiationStart(context, kind, input.terms);
    const now = this.nowProvider();
    const blockingNegotiation = await this.repository.findBlockingNegotiationForPlayer(userId, input.playerId);
    if (blockingNegotiation) {
      throw new AppError(
        'Ce joueur est déjà en négociation ou sous accord. Ouvrez le dossier existant au lieu de relancer une offre.',
        409,
        'NEGOTIATION_ALREADY_EXISTS',
      );
    }
    const terms = normalizeOfferTerms(input.terms, context);
    const initial = buildInitialNegotiationRecord(context, kind, terms, now);
    const negotiation = await this.repository.createNegotiation(initial);
    await this.addManagerOffer(negotiation, terms, now);
    await this.notifyBuyerClub(negotiation, now, 'Négociation lancée');

    if (kind === 'TRANSFER') {
      await this.notifySellerClub(negotiation, now);
    }

    return this.mapView(negotiation);
  }

  async getNegotiation(userId: string, negotiationId: string) {
    const negotiation = await this.findNegotiationOrThrow(userId, negotiationId);
    const advanced = await this.processDueResponses(negotiation, this.nowProvider());
    return this.mapView(advanced);
  }

  async listNegotiations(userId: string) {
    const now = this.nowProvider();
    const negotiations = await this.repository.listNegotiationsForUser(userId);
    const advanced = await Promise.all(negotiations.map((item) => this.processDueResponses(item, now)));
    return advanced.map((item) => this.mapView(item));
  }

  async sendOffer(userId: string, negotiationId: string, termsInput: NegotiationOfferInput) {
    const now = this.nowProvider();
    const existing = await this.findNegotiationOrThrow(userId, negotiationId);
    const negotiation = await this.processDueResponses(existing, now);

    if (isTerminalStatus(negotiation.status)) {
      throw new AppError('Cette négociation est terminée.', 400, 'NEGOTIATION_CLOSED');
    }
    if (negotiation.status === 'WAITING_CLUB') {
      throw new AppError('Le club vendeur réfléchit encore à votre offre.', 409, 'NEGOTIATION_WAITING_RESPONSE');
    }
    if (negotiation.status === 'WAITING_PLAYER') {
      throw new AppError('Le joueur et son agent étudient encore votre proposition.', 409, 'NEGOTIATION_WAITING_RESPONSE');
    }

    const terms = normalizeOfferTerms(termsInput, {
      buyerClub: negotiation.buyerClub,
      exchangePlayer: negotiation.exchangePlayer,
      player: negotiation.player,
      sellerClub: negotiation.sellerClub,
    });
    const updated = await this.repository.updateNegotiation(negotiation.id, {
      ...terms,
      round: negotiation.round + 1,
      updatedAt: now,
    });
    await this.addManagerOffer(updated, terms, now);

    if (updated.kind === 'TRANSFER' && updated.stage === 'CLUB') {
      if (updated.sellerClub?.kind === 'HUMAN') {
        const waiting = await this.repository.updateNegotiation(updated.id, {
          responseDueAt: null,
          status: 'WAITING_CLUB',
          updatedAt: now,
        });
        await this.notifySellerClub(waiting, now);
        return this.mapView(waiting);
      }

      const response = evaluateBotClubTransferOffer({
        currentRound: updated.round,
        offer: toClubOfferTerms(updated),
        player: updated.player,
        sellerClub: updated.sellerClub ?? updated.buyerClub,
      });
      const waiting = await this.repository.updateNegotiation(updated.id, {
        responseDueAt: addHours(now, response.responseDelayHours),
        status: 'WAITING_CLUB',
        updatedAt: now,
      });
      return this.mapView(waiting);
    }

    const waiting = await this.schedulePlayerResponse(updated, now);
    return this.mapView(waiting);
  }

  async respondAsSellerClub(userId: string, negotiationId: string, input: SellerNegotiationResponseInput) {
    const now = this.nowProvider();
    const negotiation = await this.repository.findNegotiationForSellerUser(userId, negotiationId);
    if (!negotiation) {
      throw new AppError('Négociation vendeur introuvable.', 404, 'NEGOTIATION_NOT_FOUND');
    }
    if (negotiation.kind !== 'TRANSFER' || negotiation.stage !== 'CLUB') {
      throw new AppError('Cette réponse est réservée à la phase club vendeur.', 400, 'NEGOTIATION_NOT_IN_CLUB_STAGE');
    }
    if (isTerminalStatus(negotiation.status)) {
      throw new AppError('Cette négociation est terminée.', 400, 'NEGOTIATION_CLOSED');
    }
    if (negotiation.status !== 'WAITING_CLUB') {
      throw new AppError(
        'Vous avez déjà répondu à cette offre. Attendez la réponse du club acheteur avant une nouvelle action.',
        409,
        'NEGOTIATION_WAITING_RESPONSE',
      );
    }

    if (input.decision === 'ACCEPT') {
      await this.repository.addOffer(negotiation.id, buildOfferRecord({
        actor: 'SELLER_CLUB',
        decision: 'ACCEPT',
        message: `${negotiation.sellerClub?.name ?? 'Le club vendeur'} accepte l'offre de transfert.`,
        negotiation,
        now,
      }));
      const playerStage = await this.repository.updateNegotiation(negotiation.id, {
        responseDueAt: null,
        stage: 'PLAYER',
        status: 'PLAYER_COUNTERED',
        updatedAt: now,
      });
      await this.notifyBuyerClub(playerStage, now, 'Réponse positive du club vendeur');
      return this.mapView(playerStage);
    }

    if (input.decision === 'REJECT') {
      await this.repository.addOffer(negotiation.id, buildOfferRecord({
        actor: 'SELLER_CLUB',
        decision: 'REJECT',
        message: `${negotiation.sellerClub?.name ?? 'Le club vendeur'} refuse l'offre de transfert.`,
        negotiation,
        now,
      }));
      const rejected = await this.repository.updateNegotiation(negotiation.id, {
        responseDueAt: null,
        stage: 'COMPLETED',
        status: 'REJECTED',
        updatedAt: now,
      });
      await this.notifyBuyerClub(rejected, now, 'Offre refusée par le club vendeur');
      return this.mapView(rejected);
    }

    const terms = normalizeOfferTerms(input.terms ?? {}, {
      buyerClub: negotiation.buyerClub,
      exchangePlayer: negotiation.exchangePlayer,
      player: negotiation.player,
      sellerClub: negotiation.sellerClub,
    });
    const counterNegotiation = {
      ...negotiation,
      cashAddonMinor: terms.cashAddonMinor,
      transferFeeMinor: terms.transferFeeMinor,
    };
    await this.repository.addOffer(negotiation.id, buildOfferRecord({
      actor: 'SELLER_CLUB',
      decision: 'COUNTER',
      message: `${negotiation.sellerClub?.name ?? 'Le club vendeur'} demande une meilleure offre.`,
      negotiation: counterNegotiation,
      now,
    }));
    const countered = await this.repository.updateNegotiation(negotiation.id, {
      cashAddonMinor: terms.cashAddonMinor,
      responseDueAt: null,
      status: 'CLUB_COUNTERED',
      transferFeeMinor: terms.transferFeeMinor,
      updatedAt: now,
    });
    await this.notifyBuyerClub(countered, now, 'Contre-proposition du club vendeur');
    return this.mapView(countered);
  }

  async cancelNegotiation(userId: string, negotiationId: string) {
    const now = this.nowProvider();
    const negotiation = await this.findNegotiationOrThrow(userId, negotiationId);
    if (isTerminalStatus(negotiation.status)) {
      return this.mapView(negotiation);
    }

    await this.repository.addOffer(negotiation.id, buildOfferRecord({
      actor: 'BUYER_MANAGER',
      decision: 'CANCEL',
      message: 'Le manager annule la négociation.',
      negotiation,
      now,
    }));
    const cancelled = await this.repository.updateNegotiation(negotiation.id, {
      stage: 'COMPLETED',
      status: 'CANCELLED',
      updatedAt: now,
    });
    return this.mapView(cancelled);
  }

  private async findNegotiationOrThrow(userId: string, negotiationId: string) {
    const negotiation = await this.repository.findNegotiationForUser(userId, negotiationId);
    if (!negotiation) {
      throw new AppError('Négociation introuvable.', 404, 'NEGOTIATION_NOT_FOUND');
    }
    return negotiation;
  }

  private async processDueResponses(negotiation: TransferNegotiationRecord, now: Date): Promise<TransferNegotiationRecord> {
    if (negotiation.status === 'ACCEPTED') {
      return this.repository.applyAcceptedNegotiation?.(negotiation.id, now) ?? negotiation;
    }

    if (negotiation.status === 'WAITING_PLAYER') {
      if (negotiation.responseDueAt && negotiation.responseDueAt.getTime() > now.getTime()) {
        return negotiation;
      }
      return this.applyPlayerResponse(negotiation, now);
    }

    if (
      negotiation.kind !== 'TRANSFER' ||
      negotiation.status !== 'WAITING_CLUB' ||
      !negotiation.responseDueAt ||
      negotiation.responseDueAt.getTime() > now.getTime()
    ) {
      return negotiation;
    }

    if (negotiation.sellerClub?.kind === 'HUMAN') {
      return negotiation;
    }

    const response = evaluateBotClubTransferOffer({
      currentRound: Math.max(1, negotiation.round),
      offer: toClubOfferTerms(negotiation),
      player: negotiation.player,
      sellerClub: negotiation.sellerClub ?? negotiation.buyerClub,
    });
    await this.repository.addOffer(negotiation.id, buildOfferRecord({
      acceptanceScore: response.acceptanceScore,
      actor: 'SELLER_CLUB',
      decision: response.decision,
      message: response.message,
      negotiation: {
        ...negotiation,
        cashAddonMinor: response.counterOffer?.cashAddonMinor ?? negotiation.cashAddonMinor,
        transferFeeMinor: response.counterOffer?.transferFeeMinor ?? negotiation.transferFeeMinor,
      },
      now,
    }));

    if (response.decision === 'ACCEPT') {
      const accepted = await this.repository.updateNegotiation(negotiation.id, {
        responseDueAt: null,
        stage: 'PLAYER',
        status: 'PLAYER_COUNTERED',
        updatedAt: now,
      });
      await this.notifyBuyerClub(accepted, now, 'Accord du club vendeur');
      return accepted;
    }

    if (response.decision === 'COUNTER' && response.counterOffer) {
      const countered = await this.repository.updateNegotiation(negotiation.id, {
        cashAddonMinor: response.counterOffer.cashAddonMinor,
        responseDueAt: null,
        status: 'CLUB_COUNTERED',
        transferFeeMinor: response.counterOffer.transferFeeMinor,
        updatedAt: now,
      });
      await this.notifyBuyerClub(countered, now, 'Contre-proposition du club vendeur');
      return countered;
    }

    const rejected = await this.repository.updateNegotiation(negotiation.id, {
      responseDueAt: null,
      stage: 'COMPLETED',
      status: 'REJECTED',
      updatedAt: now,
    });
    await this.notifyBuyerClub(rejected, now, 'Offre refusée par le club vendeur');
    return rejected;
  }

  private async applyPlayerResponse(negotiation: TransferNegotiationRecord, now: Date) {
    const response = evaluatePlayerContractOffer({
      currentRound: Math.max(1, negotiation.round),
      offer: toContractOfferTerms(negotiation),
      player: negotiation.player,
    });
    const responseTerms = response.counterOffer
      ? {
          releaseClauseMinor: response.counterOffer.releaseClauseMinor,
          role: response.counterOffer.role,
          salaryMinor: response.counterOffer.salaryMinor,
          signingBonusMinor: response.counterOffer.signingBonusMinor,
          years: response.counterOffer.years,
        }
      : {};

    await this.repository.addOffer(negotiation.id, buildOfferRecord({
      acceptanceScore: response.acceptanceScore,
      actor: 'PLAYER_AGENT',
      decision: response.decision === 'WALK_AWAY' ? 'WALK_AWAY' : response.decision,
      message: response.message,
      negotiation: {
        ...negotiation,
        ...responseTerms,
      },
      now,
    }));

    const patience = clamp(negotiation.patience + response.patienceDelta, 0, 100);
    if (response.decision === 'ACCEPT') {
      const accepted = await this.repository.updateNegotiation(negotiation.id, {
        acceptedAt: now,
        patience,
        responseDueAt: null,
        stage: 'COMPLETED',
        status: 'ACCEPTED',
        updatedAt: now,
      });
      const applied = await (this.repository.applyAcceptedNegotiation?.(accepted.id, now) ?? Promise.resolve(accepted));
      await this.notifyBuyerClub(applied, now, 'Accord trouvé');
      return applied;
    }

    if (response.decision === 'COUNTER' && response.counterOffer) {
      const countered = await this.repository.updateNegotiation(negotiation.id, {
        patience,
        releaseClauseMinor: response.counterOffer.releaseClauseMinor,
        responseDueAt: null,
        role: response.counterOffer.role,
        salaryMinor: response.counterOffer.salaryMinor,
        signingBonusMinor: response.counterOffer.signingBonusMinor,
        stage: 'PLAYER',
        status: 'PLAYER_COUNTERED',
        updatedAt: now,
        years: response.counterOffer.years,
      });
      await this.notifyBuyerClub(countered, now, 'Contre-proposition du joueur');
      return countered;
    }

    const rejected = await this.repository.updateNegotiation(negotiation.id, {
      patience,
      responseDueAt: null,
      stage: 'COMPLETED',
      status: 'REJECTED',
      updatedAt: now,
    });
    await this.notifyBuyerClub(rejected, now, 'Négociation refusée');
    return rejected;
  }

  private async addManagerOffer(negotiation: TransferNegotiationRecord, terms: NormalizedNegotiationTerms, now: Date) {
    await this.repository.addOffer(negotiation.id, buildOfferRecord({
      actor: 'BUYER_MANAGER',
      decision: 'OFFER',
      message: 'Offre envoyée par le manager.',
      negotiation: {
        ...negotiation,
        ...terms,
      },
      now,
    }));
  }

  private resolvePlayerResponseDueAt(negotiation: TransferNegotiationRecord, now: Date) {
    const response = evaluatePlayerContractOffer({
      currentRound: Math.max(1, negotiation.round),
      offer: toContractOfferTerms(negotiation),
      player: negotiation.player,
    });
    return addHours(now, response.responseDelayHours);
  }

  private async schedulePlayerResponse(negotiation: TransferNegotiationRecord, now: Date) {
    return this.repository.updateNegotiation(negotiation.id, {
      responseDueAt: this.resolvePlayerResponseDueAt(negotiation, now),
      stage: 'PLAYER',
      status: 'WAITING_PLAYER',
      updatedAt: now,
    });
  }

  private async notifySellerClub(negotiation: TransferNegotiationRecord, now: Date) {
    if (negotiation.kind !== 'TRANSFER' || negotiation.sellerClub?.kind !== 'HUMAN' || !negotiation.sellerClubId) {
      return;
    }

    await this.repository.notifyNegotiationInbox({
      actionLabel: "Voir l'offre",
      body: `${negotiation.buyerClub.name} propose ${formatMoney(negotiation.transferFeeMinor)} pour ${negotiation.player.displayName}. Vous pouvez accepter, refuser ou envoyer une contre-proposition depuis l'écran transferts.`,
      clubId: negotiation.sellerClubId,
      createdAt: now,
      fingerprint: `transfer-negotiation:${negotiation.id}:seller`,
      metadata: {
        negotiationId: negotiation.id,
        playerId: negotiation.playerId,
        source: 'TRANSFER_NEGOTIATION',
      },
      priority: 'HIGH',
      summary: `${negotiation.buyerClub.name} veut recruter ${negotiation.player.displayName}.`,
      title: `Offre reçue pour ${negotiation.player.displayName}`,
    });
  }

  private async notifyBuyerClub(negotiation: TransferNegotiationRecord, now: Date, title: string) {
    await this.repository.notifyNegotiationInbox({
      actionLabel: 'Ouvrir négociation',
      body: buildBuyerNotificationBody(negotiation),
      clubId: negotiation.buyerClubId,
      createdAt: now,
      fingerprint: `transfer-negotiation:${negotiation.id}:buyer:${negotiation.status}`,
      metadata: {
        negotiationId: negotiation.id,
        playerId: negotiation.playerId,
        source: 'TRANSFER_NEGOTIATION',
      },
      priority: negotiation.status === 'REJECTED' ? 'MEDIUM' : 'HIGH',
      summary: `${negotiation.player.displayName}: ${formatNegotiationStatus(negotiation.status)}.`,
      title,
    });
  }

  private mapView(negotiation: TransferNegotiationRecord): TransferNegotiationView {
    const { offers: _offers, ...data } = negotiation;
    return {
      negotiation: {
        ...data,
        acceptedAt: data.acceptedAt?.toISOString() ?? null,
        createdAt: data.createdAt.toISOString(),
        expiresAt: data.expiresAt?.toISOString() ?? null,
        responseDueAt: data.responseDueAt?.toISOString() ?? null,
        updatedAt: data.updatedAt.toISOString(),
      },
      timeline: negotiation.offers
        .slice()
        .sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime())
        .map((offer) => ({
          ...offer,
          createdAt: offer.createdAt.toISOString(),
        })),
    };
  }
}

type NormalizedNegotiationTerms = {
  cashAddonMinor: number;
  exchangePlayerId: string | null;
  releaseClauseMinor: number | null;
  role: NegotiationRole;
  salaryMinor: number;
  signingBonusMinor: number;
  transferFeeMinor: number;
  years: number;
};

function resolveNegotiationKind(context: NegotiationStartContext): TransferNegotiationKind {
  if (context.player.clubId === context.buyerClub.id) return 'CONTRACT_RENEWAL';
  if (!context.player.clubId) return 'FREE_AGENT';
  return 'TRANSFER';
}

function validateNegotiationStart(
  context: NegotiationStartContext,
  kind: TransferNegotiationKind,
  terms: NegotiationOfferInput,
) {
  if (terms.exchangePlayerId && !context.exchangePlayer) {
    throw new AppError('Joueur proposé en échange introuvable.', 404, 'EXCHANGE_PLAYER_NOT_FOUND');
  }
  if (terms.exchangePlayerId && context.exchangePlayer?.clubId !== context.buyerClub.id) {
    throw new AppError("Le joueur proposé en échange n'appartient pas à votre club.", 400, 'INVALID_EXCHANGE_PLAYER');
  }
  if (kind === 'TRANSFER' && !context.sellerClub) {
    throw new AppError('Club vendeur introuvable pour ce joueur.', 404, 'SELLER_CLUB_NOT_FOUND');
  }
}

function buildInitialNegotiationRecord(
  context: NegotiationStartContext,
  kind: TransferNegotiationKind,
  terms: NormalizedNegotiationTerms,
  now: Date,
): Omit<TransferNegotiationRecord, 'id' | 'offers'> {
  const status = kind === 'TRANSFER' ? 'WAITING_CLUB' : 'WAITING_PLAYER';
  const stage = kind === 'TRANSFER' ? 'CLUB' : 'PLAYER';
  const responseDueAt = kind === 'TRANSFER'
    ? context.sellerClub?.kind !== 'HUMAN'
      ? addHours(now, evaluateBotClubTransferOffer({
          currentRound: 1,
          offer: {
            cashAddonMinor: terms.cashAddonMinor,
            exchangePlayer: context.exchangePlayer,
            transferFeeMinor: terms.transferFeeMinor,
          },
          player: context.player,
          sellerClub: context.sellerClub ?? context.buyerClub,
        }).responseDelayHours)
      : null
    : addHours(now, evaluatePlayerContractOffer({
        currentRound: 1,
        offer: {
          releaseClauseMinor: terms.releaseClauseMinor,
          role: terms.role,
          salaryMinor: terms.salaryMinor,
          signingBonusMinor: terms.signingBonusMinor,
          years: terms.years,
        },
        player: context.player,
      }).responseDelayHours);

  return {
    acceptedAt: null,
    buyerClub: context.buyerClub,
    buyerClubId: context.buyerClub.id,
    cashAddonMinor: terms.cashAddonMinor,
    createdAt: now,
    exchangePlayer: context.exchangePlayer,
    exchangePlayerId: terms.exchangePlayerId,
    expiresAt: addHours(now, kind === 'TRANSFER' ? 72 : 48),
    kind,
    metadata: null,
    patience: 100,
    player: context.player,
    playerId: context.player.id,
    releaseClauseMinor: terms.releaseClauseMinor,
    responseDueAt,
    role: terms.role,
    round: 1,
    salaryMinor: terms.salaryMinor,
    sellerClub: context.sellerClub,
    sellerClubId: context.sellerClub?.id ?? null,
    signingBonusMinor: terms.signingBonusMinor,
    stage,
    status,
    transferFeeMinor: terms.transferFeeMinor,
    updatedAt: now,
    years: terms.years,
  };
}

function normalizeOfferTerms(input: NegotiationOfferInput, context: NegotiationStartContext): NormalizedNegotiationTerms {
  const expectedSalaryMinor = estimateExpectedSalaryMinor(context.player);
  const defaultRole = context.player.overall >= 65 ? 'IMPORTANT' : context.player.potential >= 72 ? 'IMPORTANT' : 'ROTATION';
  const transferFeeMinor = Math.max(0, input.transferFeeMinor ?? (context.sellerClub ? estimateClubAskingPriceMinor(context.player, context.sellerClub) : 0));

  return {
    cashAddonMinor: Math.max(0, input.cashAddonMinor ?? 0),
    exchangePlayerId: input.exchangePlayerId ?? null,
    releaseClauseMinor: input.releaseClauseMinor ?? Math.round(context.player.marketValueMinor * 1.7),
    role: input.role ?? defaultRole,
    salaryMinor: Math.max(0, input.salaryMinor ?? expectedSalaryMinor),
    signingBonusMinor: Math.max(0, input.signingBonusMinor ?? Math.round(context.player.marketValueMinor * 0.08)),
    transferFeeMinor,
    years: clamp(input.years ?? 3, 1, 5),
  };
}

function toContractOfferTerms(negotiation: TransferNegotiationRecord): ContractOfferTerms {
  return {
    releaseClauseMinor: negotiation.releaseClauseMinor,
    role: negotiation.role ?? 'ROTATION',
    salaryMinor: negotiation.salaryMinor ?? estimateExpectedSalaryMinor(negotiation.player),
    signingBonusMinor: negotiation.signingBonusMinor,
    years: negotiation.years ?? 3,
  };
}

function toClubOfferTerms(negotiation: TransferNegotiationRecord): ClubTransferOfferTerms {
  return {
    cashAddonMinor: negotiation.cashAddonMinor,
    exchangePlayer: negotiation.exchangePlayer,
    transferFeeMinor: negotiation.transferFeeMinor,
  };
}

function buildOfferRecord(input: {
  acceptanceScore?: number | null;
  actor: TransferNegotiationActor;
  decision: TransferNegotiationDecision;
  message: string;
  negotiation: TransferNegotiationRecord;
  now: Date;
}): Omit<TransferNegotiationOfferRecord, 'id'> {
  return {
    acceptanceScore: input.acceptanceScore ?? null,
    actor: input.actor,
    cashAddonMinor: input.negotiation.cashAddonMinor,
    createdAt: input.now,
    decision: input.decision,
    exchangePlayerId: input.negotiation.exchangePlayerId,
    message: input.message,
    releaseClauseMinor: input.negotiation.releaseClauseMinor,
    role: input.negotiation.role,
    salaryMinor: input.negotiation.salaryMinor,
    signingBonusMinor: input.negotiation.signingBonusMinor,
    transferFeeMinor: input.negotiation.transferFeeMinor,
    years: input.negotiation.years,
  };
}

function isTerminalStatus(status: TransferNegotiationStatus) {
  return status === 'ACCEPTED' || status === 'CANCELLED' || status === 'EXPIRED' || status === 'REJECTED';
}

export function isBlockingNegotiationStatus(status: TransferNegotiationStatus) {
  return status === 'ACCEPTED' || status === 'CLUB_COUNTERED' || status === 'PLAYER_COUNTERED' || status === 'WAITING_CLUB' || status === 'WAITING_PLAYER';
}

function addHours(date: Date, hours: number) {
  return new Date(date.getTime() + hours * hourMs);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function formatMoney(value: number) {
  if (Math.abs(value) >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')} M DZD`;
  }

  return `${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD`;
}

function formatNegotiationStatus(status: TransferNegotiationStatus) {
  const labels: Record<TransferNegotiationStatus, string> = {
    ACCEPTED: 'accord trouvé',
    CANCELLED: 'annulée',
    CLUB_COUNTERED: 'contre-proposition club',
    EXPIRED: 'expirée',
    PLAYER_COUNTERED: 'contre-proposition joueur',
    REJECTED: 'refusée',
    WAITING_CLUB: 'attente club vendeur',
    WAITING_PLAYER: 'attente joueur',
  };
  return labels[status];
}

function buildBuyerNotificationBody(negotiation: TransferNegotiationRecord) {
  if (negotiation.status === 'WAITING_CLUB') {
    return `Votre offre pour ${negotiation.player.displayName} est envoyée à ${negotiation.sellerClub?.name ?? 'son club'}. Vous serez prévenu dès la réponse.`;
  }
  if (needsInitialPlayerContractOffer(negotiation)) {
    return `${negotiation.sellerClub?.name ?? 'Le club vendeur'} accepte de vendre ${negotiation.player.displayName}. Ouvrez la négociation pour proposer le salaire, la durée, le rôle et la prime au joueur.`;
  }
  if (negotiation.status === 'WAITING_PLAYER') {
    return `Votre proposition pour ${negotiation.player.displayName} est transmise au joueur et à son agent. Réponse attendue dans quelques heures.`;
  }
  if (negotiation.status === 'ACCEPTED') {
    return `${negotiation.player.displayName} a accepté. Le dossier est en accord trouvé et le joueur ne doit plus être relancé depuis le marché.`;
  }
  if (negotiation.status === 'CLUB_COUNTERED' || negotiation.status === 'PLAYER_COUNTERED') {
    return `${negotiation.player.displayName} attend votre réponse. Statut actuel: ${formatNegotiationStatus(negotiation.status)}.`;
  }
  return `${negotiation.player.displayName}: ${formatNegotiationStatus(negotiation.status)}.`;
}

function needsInitialPlayerContractOffer(negotiation: TransferNegotiationRecord) {
  return negotiation.kind === 'TRANSFER' &&
    negotiation.stage === 'PLAYER' &&
    negotiation.status === 'PLAYER_COUNTERED' &&
    !negotiation.offers.some((offer) => offer.actor === 'PLAYER_AGENT');
}
