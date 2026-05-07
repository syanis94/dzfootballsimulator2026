import { AppError } from '../../http/app-error.js';
import type { FriendsRepository } from './friends.repository.js';

const MAX_FRIENDS = 50;
const MAX_MESSAGE_LENGTH = 500;
const CHALLENGE_EXPIRY_HOURS = 24;
const MAX_PENDING_CHALLENGES = 2;
const RE_REQUEST_COOLDOWN_DAYS = 7;
const FRIENDLY_CHALLENGE_MIN_GAP_MS = 2 * 60 * 60 * 1000;

export type FriendlyChallengeVenue = 'AWAY' | 'HOME' | 'NEUTRAL';

export type CreateFriendlyChallengeInput = {
  friendClubId: string;
  scheduledAt?: string;
  venue?: FriendlyChallengeVenue;
};

export class FriendsService {
  constructor(private readonly repo: FriendsRepository) {}

  async searchUsers(query: string, currentUserId: string) {
    return this.repo.searchUsers(query, currentUserId, 20);
  }

  async sendFriendRequest(currentUserId: string, input: { friendCode?: string; userId?: string }) {
    let receiverId = input.userId;

    if (input.friendCode) {
      const user = await this.repo.findUserByFriendCode(input.friendCode);
      if (!user) {
        throw new AppError('Utilisateur introuvable avec ce code ami.', 404, 'USER_NOT_FOUND');
      }
      receiverId = user.id;
    }

    if (!receiverId) {
      throw new AppError('Un code ami ou un identifiant est requis.', 400, 'INVALID_INPUT');
    }

    if (receiverId === currentUserId) {
      throw new AppError('Vous ne pouvez pas vous ajouter vous-même.', 400, 'CANNOT_FRIEND_SELF');
    }

    const friendCount = await this.repo.countAcceptedFriends(currentUserId);
    if (friendCount >= MAX_FRIENDS) {
      throw new AppError(`Vous avez atteint la limite de ${MAX_FRIENDS} amis.`, 400, 'MAX_FRIENDS_REACHED');
    }

    const existing = await this.repo.findExistingFriendship(currentUserId, receiverId);

    if (existing) {
      if (existing.status === 'ACCEPTED') {
        throw new AppError('Vous êtes déjà amis.', 409, 'ALREADY_FRIENDS');
      }

      if (existing.status === 'BLOCKED') {
        throw new AppError('Impossible d\'envoyer une demande à cet utilisateur.', 403, 'USER_BLOCKED');
      }

      if (existing.status === 'PENDING') {
        throw new AppError('Une demande est déjà en cours.', 409, 'REQUEST_ALREADY_PENDING');
      }

      if (existing.status === 'REJECTED') {
        const daysSinceRejection = (Date.now() - existing.updatedAt.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceRejection < RE_REQUEST_COOLDOWN_DAYS) {
          throw new AppError(
            `Vous devez attendre ${RE_REQUEST_COOLDOWN_DAYS} jours après un refus pour renvoyer une demande.`,
            429,
            'RE_REQUEST_COOLDOWN',
          );
        }
      }
    }

    // If there was a rejected request, delete it so a fresh one can be created
    if (existing && existing.status === 'REJECTED') {
      await this.repo.removeFriend(existing.id, currentUserId);
    }

    const friendship = await this.repo.sendFriendRequest(currentUserId, receiverId);
    return friendship;
  }

  async acceptFriendRequest(friendshipId: string, userId: string) {
    const receiverFriendCount = await this.repo.countAcceptedFriends(userId);
    if (receiverFriendCount >= MAX_FRIENDS) {
      throw new AppError(`Vous avez atteint la limite de ${MAX_FRIENDS} amis.`, 400, 'MAX_FRIENDS_REACHED');
    }

    try {
      return await this.repo.acceptFriendRequest(friendshipId, userId);
    } catch {
      throw new AppError('Demande introuvable ou déjà traitée.', 404, 'REQUEST_NOT_FOUND');
    }
  }

  async rejectFriendRequest(friendshipId: string, userId: string) {
    try {
      return await this.repo.rejectFriendRequest(friendshipId, userId);
    } catch {
      throw new AppError('Demande introuvable ou déjà traitée.', 404, 'REQUEST_NOT_FOUND');
    }
  }

  async removeFriend(friendshipId: string, userId: string) {
    try {
      await this.repo.removeFriend(friendshipId, userId);
    } catch {
      throw new AppError('Amitié introuvable.', 404, 'FRIENDSHIP_NOT_FOUND');
    }
  }

  async blockUser(currentUserId: string, targetUserId: string) {
    if (targetUserId === currentUserId) {
      throw new AppError('Vous ne pouvez pas vous bloquer vous-même.', 400, 'CANNOT_BLOCK_SELF');
    }
    return this.repo.blockUser(currentUserId, targetUserId);
  }

  async listFriends(userId: string) {
    return this.repo.listFriends(userId);
  }

  async listPendingRequests(userId: string) {
    return this.repo.listPendingRequests(userId);
  }

  async listSentRequests(userId: string) {
    return this.repo.listSentRequests(userId);
  }

  async getFriendCounts(userId: string) {
    return this.repo.getFriendCounts(userId);
  }

  async sendMessage(senderId: string, receiverId: string, content: string) {
    if (content.length > MAX_MESSAGE_LENGTH) {
      throw new AppError(`Le message ne peut pas dépasser ${MAX_MESSAGE_LENGTH} caractères.`, 400, 'MESSAGE_TOO_LONG');
    }

    const areFriends = await this.repo.areFriends(senderId, receiverId);
    if (!areFriends) {
      throw new AppError('Vous ne pouvez envoyer des messages qu\'à vos amis.', 403, 'NOT_FRIENDS');
    }

    return this.repo.sendMessage(senderId, receiverId, content);
  }

  async getMessages(userId: string, friendId: string, cursor?: string, limit?: number) {
    const areFriends = await this.repo.areFriends(userId, friendId);
    if (!areFriends) {
      throw new AppError('Vous ne pouvez voir les messages qu\'avec vos amis.', 403, 'NOT_FRIENDS');
    }

    return this.repo.getMessages(userId, friendId, cursor, limit);
  }

  async markMessagesRead(userId: string, senderId: string) {
    await this.repo.markMessagesRead(userId, senderId);
  }

  async createFriendlyChallenge(userId: string, input: CreateFriendlyChallengeInput | string) {
    const challengeInput = normalizeChallengeInput(input);
    const myClub = await this.repo.getClubByUserId(userId);
    if (!myClub) {
      throw new AppError('Vous devez posséder un club pour envoyer une demande de match amical.', 400, 'NO_CLUB');
    }

    if (myClub.id === challengeInput.friendClubId) {
      throw new AppError('Vous ne pouvez pas vous envoyer une demande de match amical.', 400, 'CANNOT_CHALLENGE_SELF');
    }

    const targetClub = await this.repo.getClubById(challengeInput.friendClubId);
    if (!targetClub?.ownerId) {
      throw new AppError('Le club ciblé doit appartenir à un ami.', 404, 'FRIEND_CLUB_NOT_FOUND');
    }

    const areFriends = await this.repo.areFriends(userId, targetClub.ownerId);
    if (!areFriends) {
      throw new AppError('Vous ne pouvez demander un match amical qu’au club d’un ami.', 403, 'NOT_FRIENDS');
    }

    const pendingCount = await this.repo.countPendingChallengesSent(myClub.id);
    if (pendingCount >= MAX_PENDING_CHALLENGES) {
      throw new AppError(
        `Vous avez atteint la limite de ${MAX_PENDING_CHALLENGES} demandes de match amical en attente.`,
        400,
        'MAX_PENDING_CHALLENGES',
      );
    }

    const expiresAt = new Date(Date.now() + CHALLENGE_EXPIRY_HOURS * 60 * 60 * 1000);
    const scheduledAt = resolveChallengeScheduledAt(challengeInput.scheduledAt);
    await this.ensureFriendlyChallengeSlotAvailable([myClub.id, challengeInput.friendClubId], scheduledAt);
    const challenge = await this.repo.createFriendlyChallenge(myClub.id, challengeInput.friendClubId, expiresAt, {
      scheduledAt,
      venue: challengeInput.venue,
    });

    return mapFriendlyChallenge(challenge);
  }

  async respondToChallenge(challengeId: string, userId: string, accept: boolean) {
    const challenge = await this.repo.getChallengeById(challengeId);
    if (!challenge) {
      throw new AppError('Demande de match amical introuvable.', 404, 'CHALLENGE_NOT_FOUND');
    }

    if (challenge.challengedClub.ownerId !== userId) {
      throw new AppError('Seul le propriétaire du club invité peut répondre.', 403, 'NOT_CHALLENGED_CLUB_OWNER');
    }

    if (challenge.status !== 'PENDING') {
      throw new AppError('Cette demande de match amical a déjà été traitée.', 400, 'CHALLENGE_ALREADY_RESPONDED');
    }

    if (challenge.expiresAt < new Date()) {
      throw new AppError('Cette demande de match amical a expiré.', 400, 'CHALLENGE_EXPIRED');
    }

    const myClub = await this.repo.getClubByUserId(userId);
    if (!myClub) {
      throw new AppError('Club introuvable.', 404, 'CLUB_NOT_FOUND');
    }

    if (accept) {
      await this.ensureFriendlyChallengeSlotAvailable(
        [challenge.challengerClubId, challenge.challengedClubId],
        challenge.scheduledAt ?? createDefaultFriendlyChallengeSchedule(),
      );
    }

    const updated = await this.repo.respondToChallenge(challengeId, myClub.id, accept);

    return mapFriendlyChallenge(updated);
  }

  async listPendingChallenges(userId: string) {
    const club = await this.repo.getClubByUserId(userId);
    if (!club) {
      return [];
    }
    return this.repo.listPendingChallenges(club.id);
  }

  async updateUserLastActive(userId: string) {
    await this.repo.updateUserLastActive(userId);
  }

  private async ensureFriendlyChallengeSlotAvailable(clubIds: string[], scheduledAt: Date) {
    const fixtures = await this.repo.findFixturesNearClubs(clubIds, scheduledAt, FRIENDLY_CHALLENGE_MIN_GAP_MS);
    const conflictingFixture = fixtures.find((fixture) => {
      const fixtureTime = fixture.scheduledAt?.getTime();
      return typeof fixtureTime === 'number' && Math.abs(fixtureTime - scheduledAt.getTime()) <= FRIENDLY_CHALLENGE_MIN_GAP_MS;
    });

    if (!conflictingFixture) {
      return;
    }

    throw new AppError(
      `Impossible de programmer ce match amical à moins de 2 heures de ${conflictingFixture.homeClubName} - ${conflictingFixture.awayClubName}.`,
      409,
      'FRIENDLY_CHALLENGE_TOO_CLOSE_TO_MATCH',
    );
  }
}

function normalizeChallengeInput(input: CreateFriendlyChallengeInput | string): CreateFriendlyChallengeInput {
  if (typeof input === 'string') {
    return { friendClubId: input, venue: 'HOME' };
  }

  return {
    ...input,
    venue: input.venue ?? 'HOME',
  };
}

function resolveChallengeScheduledAt(value: string | undefined) {
  if (!value) {
    return createDefaultFriendlyChallengeSchedule();
  }

  const scheduledAt = new Date(value);
  if (Number.isNaN(scheduledAt.getTime())) {
    throw new AppError('Date de demande de match amical invalide.', 400, 'INVALID_CHALLENGE_DATE');
  }

  if (scheduledAt.getTime() <= Date.now()) {
    throw new AppError('La date de la demande de match amical doit être dans le futur.', 400, 'CHALLENGE_DATE_IN_PAST');
  }

  return scheduledAt;
}

function createDefaultFriendlyChallengeSchedule() {
  const scheduledAt = new Date();
  scheduledAt.setDate(scheduledAt.getDate() + 7);
  scheduledAt.setHours(18, 0, 0, 0);
  return scheduledAt;
}

function mapFriendlyChallenge(challenge: {
  challengedClub: { id: string; name: string; ownerId?: string | null };
  challengedClubId: string;
  challengerClub: { id: string; name: string; ownerId?: string | null };
  challengerClubId: string;
  createdAt: Date;
  expiresAt: Date;
  fixtureId?: string | null;
  id: string;
  scheduledAt?: Date | null;
  status: string;
  venue?: string | null;
}) {
  return {
    challengedClubId: challenge.challengedClubId,
    challengedClubName: challenge.challengedClub.name,
    challengedUserId: challenge.challengedClub.ownerId ?? null,
    challengerClubId: challenge.challengerClubId,
    challengerClubName: challenge.challengerClub.name,
    challengerUserId: challenge.challengerClub.ownerId ?? null,
    createdAt: challenge.createdAt.toISOString(),
    expiresAt: challenge.expiresAt.toISOString(),
    fixtureId: challenge.fixtureId ?? null,
    id: challenge.id,
    scheduledAt: challenge.scheduledAt?.toISOString() ?? null,
    status: challenge.status,
    venue: challenge.venue ?? 'HOME',
  };
}
