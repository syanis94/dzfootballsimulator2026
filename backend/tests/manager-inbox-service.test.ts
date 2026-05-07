import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ManagerInboxService } from '../src/modules/notifications/manager-inbox.service.js';
import type {
  ManagerInboxMessage,
  ManagerInboxRepository,
  ManagerPlayerPromise,
} from '../src/modules/notifications/manager-inbox.types.js';

describe('ManagerInboxService', () => {
  it('generates intelligent club messages and persists them before returning the inbox', async () => {
    const syncedFingerprints: string[][] = [];
    const repository: ManagerInboxRepository = {
      async findContextByOwnerId(userId) {
        assert.equal(userId, 'manager-1');

        return {
          club: {
            createdAt: new Date('2026-05-01T09:00:00.000Z'),
            divisionId: 'division-1',
            divisionName: 'Ligue Wilaya Béjaïa - Groupe 1',
            id: 'club-1',
            managerName: 'Coach DZ',
            name: 'Bejaia FC',
          },
          news: [
            {
              body: 'La ligue confirme une réunion avant la prochaine journée.',
              createdAt: new Date('2026-05-03T10:00:00.000Z'),
              id: 'news-1',
              source: 'Ligue',
              summary: 'Réunion à préparer.',
              title: 'Réunion de la ligue',
              type: 'MANAGER_TAKEOVER',
            },
          ],
          nextMatch: {
            awayClubId: 'club-2',
            awayClubName: 'US Akbou',
            awayManagerName: 'Manager Akbou',
            homeClubId: 'club-1',
            homeClubName: 'Bejaia FC',
            homeManagerName: 'Coach DZ',
            id: 'fixture-1',
            matchday: 4,
            scheduledAt: new Date('2026-05-06T20:00:00.000Z'),
          },
          playedMatchCount: 3,
          players: [
            playerRecord('p-1', 'Karim Bouali', 28, 67, 78, '2027-08-01T00:00:00.000Z', 70, 3),
            playerRecord('p-2', 'Yanis Haddad', 78, 62, 82, '2027-06-30T00:00:00.000Z', 88, 3),
            playerRecord('p-3', 'Samir Amrane', 63, 62, 72, '2026-06-15T00:00:00.000Z', 78, 0),
          ],
          teamOverall: 63,
        };
      },
      async listActiveMessages(clubId) {
        assert.equal(clubId, 'club-1');
        const now = new Date('2026-05-04T12:00:00.000Z');

        return syncedFingerprints.at(-1)!.map((fingerprint, index) => ({
          actionLabel: 'Traiter',
          body: `Body ${fingerprint}`,
          category: categoryForFingerprint(fingerprint),
          clubId,
          createdAt: now,
          fingerprint,
          id: `message-${index}`,
          metadata: null,
          priority: fingerprint.includes('morale') ? 'HIGH' : 'MEDIUM',
          readAt: null,
          resolvedAt: null,
          responseChoices: ['ARCHIVE'] as ManagerInboxMessage['responseChoices'],
          source: 'Test',
          summary: `Summary ${fingerprint}`,
          title: fingerprint,
          updatedAt: now,
        }));
      },
      async markMessagesRead() {
        throw new Error('markMessagesRead should not be called while loading the inbox');
      },
      ...unusedInteractiveRepositoryMethods(),
      async syncGeneratedMessages(clubId, drafts) {
        assert.equal(clubId, 'club-1');
        syncedFingerprints.push(drafts.map((draft) => draft.fingerprint));
      },
    };

    const inbox = await new ManagerInboxService(repository).getMyManagerInbox(
      'manager-1',
      new Date('2026-05-04T12:00:00.000Z'),
    );

    assert.equal(syncedFingerprints.length, 1);
    assert.deepEqual(
      syncedFingerprints[0],
      [
        'player-morale:p-1',
        'player-raise:p-2',
        'player-starting:p-3',
        'player-contract:p-3',
        'press:fixture-1',
        'manager:fixture-1',
        'news:news-1',
      ],
    );
    assert.equal(inbox.unreadCount, syncedFingerprints[0].length);
    assert.equal(inbox.urgentCount > 0, true);
    assert.equal(inbox.playerCount >= 4, true);
    assert.equal(inbox.socialCount, 1);
    assert.equal(inbox.responseEffect, null);
  });

  it('marks active messages as read for the manager club', async () => {
    const readCalls: Array<{ clubId: string; messageIds: string[] }> = [];
    const now = new Date('2026-05-04T12:00:00.000Z');
    const repository: ManagerInboxRepository = {
      async findContextByOwnerId(userId) {
        assert.equal(userId, 'manager-1');

        return {
          club: {
            createdAt: now,
            divisionId: 'division-1',
            divisionName: 'Ligue Wilaya Béjaïa - Groupe 1',
            id: 'club-1',
            managerName: 'Coach DZ',
            name: 'Bejaia FC',
          },
          news: [],
          nextMatch: null,
          playedMatchCount: 0,
          players: [],
          teamOverall: 62,
        };
      },
      async listActiveMessages(clubId) {
        assert.equal(clubId, 'club-1');

        return [
          {
            actionLabel: 'Traiter',
            body: 'Body',
            category: 'SOCIAL' as const,
            clubId,
            createdAt: now,
            fingerprint: 'manager:fixture-1',
            id: 'message-1',
            metadata: null,
            priority: 'MEDIUM' as const,
            readAt: now,
            resolvedAt: null,
            responseChoices: ['ARCHIVE'] as ManagerInboxMessage['responseChoices'],
            source: 'Manager',
            summary: 'Summary',
            title: 'Message lu',
            updatedAt: now,
          },
        ];
      },
      async markMessagesRead(clubId, messageIds) {
        readCalls.push({ clubId, messageIds });
      },
      ...unusedInteractiveRepositoryMethods(),
      async syncGeneratedMessages() {
        throw new Error('syncGeneratedMessages should not be called when marking messages read');
      },
    };

    const inbox = await new ManagerInboxService(repository).markMyManagerInboxRead(
      'manager-1',
      ['message-1'],
      now,
    );

    assert.deepEqual(readCalls, [{ clubId: 'club-1', messageIds: ['message-1'] }]);
    assert.equal(inbox.unreadCount, 0);
    assert.equal(inbox.items[0]?.readAt, now);
  });

  it('guides a newly created club through the first finance decisions before the first match', async () => {
    const syncedFingerprints: string[][] = [];
    const now = new Date('2026-05-04T12:00:00.000Z');
    const repository: ManagerInboxRepository = {
      async findContextByOwnerId(userId) {
        assert.equal(userId, 'new-manager');

        return {
          club: {
            createdAt: now,
            divisionId: 'division-1',
            divisionName: 'Ligue Wilaya Tizi Ouzou - Groupe 1',
            finance: {
              algeriaCupTicketPriceMinor: 210,
              budgetMinor: 23_000_000,
              championshipTicketPriceMinor: 150,
              divisionLevel: 'WILAYA',
              matchDrawBonusMinor: 4_000,
              matchWinBonusMinor: 12_000,
              monthlyRevenueBase: 450_000,
              monthlySalaryBill: 1_350_000,
              reputation: 20,
              sponsorExpiresAt: null,
              sponsorMonthlyIncomeMinor: 0,
              sponsorTier: 'LOCAL',
              stadiumAvgAttendanceRate: 0.35,
              stadiumCapacity: 1_500,
              stadiumConcessionRate: 0.08,
              stadiumMaintenanceCostMinor: 15_000,
              stadiumTicketPriceMinor: 150,
              wilayaCupTicketPriceMinor: 180,
            },
            id: 'club-jsk',
            managerName: 'Coach JSK',
            name: 'JS Kabylie',
          },
          news: [
            {
              body: 'Ancienne actualité de division.',
              createdAt: new Date('2026-05-01T09:00:00.000Z'),
              id: 'old-news',
              source: 'Ligue',
              summary: 'Message déjà ancien.',
              title: 'Ancienne news',
              type: 'MANAGER_TAKEOVER',
            },
          ],
          nextMatch: {
            awayClubId: 'club-2',
            awayClubName: 'USM Alger',
            awayManagerName: 'Manager USMA',
            homeClubId: 'club-jsk',
            homeClubName: 'JS Kabylie',
            homeManagerName: 'Coach JSK',
            id: 'fixture-j1',
            matchday: 1,
            scheduledAt: new Date('2026-05-06T20:00:00.000Z'),
          },
          playedMatchCount: 0,
          players: [
            playerRecord('p-new-1', 'Joueur Mécontent', 20, 70, 80, '2026-06-15T00:00:00.000Z', 90, 0),
            playerRecord('p-new-2', 'Remplaçant Fort', 60, 69, 78, '2027-06-30T00:00:00.000Z', 55, 0),
          ],
          teamOverall: 68,
        };
      },
      async listActiveMessages(clubId) {
        assert.equal(clubId, 'club-jsk');
        return syncedFingerprints.at(-1)!.map((fingerprint, index) => ({
          actionLabel: 'Traiter',
          body: `Body ${fingerprint}`,
          category: categoryForFingerprint(fingerprint),
          clubId,
          createdAt: now,
          fingerprint,
          id: `message-${index}`,
          metadata: null,
          priority: 'MEDIUM' as const,
          readAt: null,
          resolvedAt: null,
          responseChoices: ['ARCHIVE'] as ManagerInboxMessage['responseChoices'],
          source: 'Test',
          summary: `Summary ${fingerprint}`,
          title: fingerprint,
          updatedAt: now,
        }));
      },
      async markMessagesRead() {
        throw new Error('markMessagesRead should not be called while loading the inbox');
      },
      ...unusedInteractiveRepositoryMethods(),
      async syncGeneratedMessages(clubId, drafts) {
        assert.equal(clubId, 'club-jsk');
        syncedFingerprints.push(drafts.map((draft) => draft.fingerprint));
      },
    };

    const inbox = await new ManagerInboxService(repository).getMyManagerInbox('new-manager', now);

    assert.deepEqual(syncedFingerprints, [['finance:sponsor-needed', 'finance:setup']]);
    assert.equal(inbox.unreadCount, 2);
    assert.equal(inbox.items.length, 2);
  });

  it('alerts the manager when the finance forecast is negative and the sponsor expires soon', async () => {
    const syncedFingerprints: string[][] = [];
    const now = new Date('2026-05-04T12:00:00.000Z');
    const repository: ManagerInboxRepository = {
      async findContextByOwnerId() {
        return {
          club: {
            createdAt: new Date('2026-04-20T09:00:00.000Z'),
            divisionId: 'division-1',
            divisionName: 'Ligue Wilaya Tizi Ouzou - Groupe 1',
            finance: {
              algeriaCupTicketPriceMinor: 210,
              budgetMinor: 4_000_000,
              championshipTicketPriceMinor: 120,
              divisionLevel: 'WILAYA',
              matchDrawBonusMinor: 10_000,
              matchWinBonusMinor: 30_000,
              monthlyRevenueBase: 100_000,
              monthlySalaryBill: 2_000_000,
              reputation: 20,
              sponsorExpiresAt: new Date('2026-05-12T00:00:00.000Z'),
              sponsorMonthlyIncomeMinor: 250_000,
              sponsorTier: 'MOBILIZ',
              stadiumAvgAttendanceRate: 0.35,
              stadiumCapacity: 1_500,
              stadiumConcessionRate: 0.08,
              stadiumMaintenanceCostMinor: 500_000,
              stadiumTicketPriceMinor: 120,
              wilayaCupTicketPriceMinor: 160,
            },
            id: 'club-jsk',
            managerName: 'Coach JSK',
            name: 'JS Kabylie',
          },
          news: [],
          nextMatch: null,
          playedMatchCount: 3,
          players: [],
          teamOverall: 68,
        };
      },
      async listActiveMessages(clubId) {
        assert.equal(clubId, 'club-jsk');
        return syncedFingerprints.at(-1)!.map((fingerprint, index) => ({
          actionLabel: 'Ouvrir finance',
          body: `Body ${fingerprint}`,
          category: categoryForFingerprint(fingerprint),
          clubId,
          createdAt: now,
          fingerprint,
          id: `message-${index}`,
          metadata: null,
          priority: 'HIGH' as const,
          readAt: null,
          resolvedAt: null,
          responseChoices: ['ARCHIVE'] as ManagerInboxMessage['responseChoices'],
          source: 'Conseiller financier',
          summary: `Summary ${fingerprint}`,
          title: fingerprint,
          updatedAt: now,
        }));
      },
      async markMessagesRead() {
        throw new Error('markMessagesRead should not be called while loading the inbox');
      },
      ...unusedInteractiveRepositoryMethods(),
      async syncGeneratedMessages(clubId, drafts) {
        assert.equal(clubId, 'club-jsk');
        syncedFingerprints.push(drafts.map((draft) => draft.fingerprint));
      },
    };

    const inbox = await new ManagerInboxService(repository).getMyManagerInbox('manager-1', now);

    assert.equal(syncedFingerprints.at(-1)?.includes('finance:sponsor-expiring'), true);
    assert.equal(syncedFingerprints.at(-1)?.includes('finance:projection-negative'), true);
    assert.equal(inbox.urgentCount, 2);
  });

  it('does not create a starting request when the bench player is not in good form', async () => {
    const syncedFingerprints: string[][] = [];
    const repository: ManagerInboxRepository = {
      async findContextByOwnerId() {
        return {
          club: {
            createdAt: new Date('2026-05-01T09:00:00.000Z'),
            divisionId: 'division-1',
            divisionName: 'Ligue Wilaya Béjaïa - Groupe 1',
            id: 'club-1',
            managerName: 'Coach DZ',
            name: 'Bejaia FC',
          },
          news: [],
          nextMatch: null,
          playedMatchCount: 4,
          players: [
            playerRecord('p-bench', 'Remplaçant Moyen', 62, 63, 70, '2027-06-30T00:00:00.000Z', 55, 0),
          ],
          teamOverall: 63,
        };
      },
      async listActiveMessages() {
        return [] as ManagerInboxMessage[];
      },
      async markMessagesRead() {
        throw new Error('markMessagesRead should not be called while loading the inbox');
      },
      ...unusedInteractiveRepositoryMethods(),
      async syncGeneratedMessages(clubId, drafts) {
        assert.equal(clubId, 'club-1');
        syncedFingerprints.push(drafts.map((draft) => draft.fingerprint));
      },
    };

    await new ManagerInboxService(repository).getMyManagerInbox('manager-1', new Date('2026-05-04T12:00:00.000Z'));

    assert.deepEqual(syncedFingerprints, [[]]);
  });

  it('resolves a player starting email with a promise and later punishes a broken promise', async () => {
    const now = new Date('2026-05-04T12:00:00.000Z');
    const afterMatch = new Date('2026-05-07T12:00:00.000Z');
    const syncedFingerprints: string[][] = [];
    const resolvedMessages: string[] = [];
    const moraleChanges: Array<{ delta: number; playerId: string }> = [];
    const promises: ManagerPlayerPromise[] = [];
    let playedMatchCount = 3;
    let playerMatchesPlayed = 0;
    const sourceMessage = inboxMessageFixture({
      category: 'PLAYER_STARTING',
      fingerprint: 'player-starting:p-3',
      id: 'message-starting',
      metadata: {
        matchesPlayedThisDivisionCycle: 0,
        overall: 62,
        playerId: 'p-3',
      },
      priority: 'MEDIUM',
      title: 'Samir Amrane veut être titulaire',
    });
    const repository: ManagerInboxRepository = {
      async findContextByOwnerId() {
        return {
          club: {
            createdAt: new Date('2026-05-01T09:00:00.000Z'),
            divisionId: 'division-1',
            divisionName: 'Ligue Wilaya Béjaïa - Groupe 1',
            id: 'club-1',
            managerName: 'Coach DZ',
            name: 'Bejaia FC',
          },
          news: [],
          nextMatch: {
            awayClubId: 'club-2',
            awayClubName: 'US Akbou',
            awayManagerName: null,
            homeClubId: 'club-1',
            homeClubName: 'Bejaia FC',
            homeManagerName: 'Coach DZ',
            id: 'fixture-4',
            matchday: 4,
            scheduledAt: new Date('2026-05-06T20:00:00.000Z'),
          },
          playedMatchCount,
          players: [
            playerRecord('p-3', 'Samir Amrane', 63, 62, 72, '2027-06-30T00:00:00.000Z', 82, playerMatchesPlayed),
          ],
          teamOverall: 63,
        };
      },
      async findMessageById(clubId, messageId) {
        assert.equal(clubId, 'club-1');
        return messageId === sourceMessage.id ? sourceMessage : null;
      },
      async listActiveMessages(clubId) {
        assert.equal(clubId, 'club-1');
        return [] as ManagerInboxMessage[];
      },
      async listArchivedMessages() {
        return [] as ManagerInboxMessage[];
      },
      async listPendingPlayerPromises() {
        return promises.filter((promise) => !promise.resolvedAt);
      },
      async markMessagesRead() {
        throw new Error('markMessagesRead should not be called');
      },
      async adjustPlayerMorale(clubId, playerId, delta) {
        assert.equal(clubId, 'club-1');
        moraleChanges.push({ delta, playerId });
      },
      async createPlayerPromise(input) {
        promises.push({
          clubId: input.clubId,
          createdAt: input.promisedAt,
          dueMatchday: input.dueMatchday,
          id: 'promise-1',
          playerId: input.playerId,
          resolvedAt: null,
          sourceMessageId: input.sourceMessageId,
          status: 'PENDING',
          baselineMatchesPlayed: input.baselineMatchesPlayed,
          promisedAt: input.promisedAt,
          updatedAt: input.promisedAt,
        });
      },
      async resolveMessageWithResponse(clubId, messageId, response) {
        assert.equal(clubId, 'club-1');
        assert.equal(response.action, 'PROMISE_STARTING');
        resolvedMessages.push(messageId);
      },
      async updatePlayerPromiseStatus(_clubId, promiseId, status) {
        const promise = promises.find((item) => item.id === promiseId);
        assert.ok(promise);
        promise.status = status;
      },
      async syncGeneratedMessages(clubId, drafts) {
        assert.equal(clubId, 'club-1');
        syncedFingerprints.push(drafts.map((draft) => draft.fingerprint));
      },
    };
    const service = new ManagerInboxService(repository);

    const respondResult = await service.respondToMyManagerInboxMessage('manager-1', {
      action: 'PROMISE_STARTING',
      messageId: 'message-starting',
    }, now);
    assert.deepEqual(resolvedMessages, ['message-starting']);
    assert.equal(promises[0]?.dueMatchday, 4);
    assert.equal(promises[0]?.baselineMatchesPlayed, 0);
    // PROFESSIONAL personality: base delta 3 * 0.7 = 2.1, rounded to 2
    assert.deepEqual(moraleChanges, [{ delta: 2, playerId: 'p-3' }]);
    assert.ok(respondResult.responseEffect);
    assert.equal(respondResult.responseEffect.playerName, 'Samir Amrane');
    assert.equal(respondResult.responseEffect.moraleDelta, 2);
    assert.equal(typeof respondResult.responseEffect.personalityReaction, 'string');

    playedMatchCount = 4;
    playerMatchesPlayed = 0;

    await service.getMyManagerInbox('manager-1', afterMatch);

    assert.equal(promises[0]?.status, 'BROKEN_NOTIFIED');
    assert.deepEqual(moraleChanges.at(-1), { delta: -12, playerId: 'p-3' });
    assert.equal(syncedFingerprints.at(-1)?.includes('promise-broken:promise-1'), true);
  });
});

function playerRecord(
  id: string,
  displayName: string,
  morale: number,
  overall: number,
  potential: number,
  expiresAt: string,
  form: number,
  matchesPlayedThisDivisionCycle: number,
  personality = 'PROFESSIONAL',
) {
  return {
    contract: {
      expiresAt: new Date(expiresAt),
      salaryMinor: 250_000,
    },
    displayName,
    form,
    id,
    matchesPlayedThisDivisionCycle,
    morale,
    overall,
    personality,
    potential,
  };
}

function categoryForFingerprint(fingerprint: string) {
  if (fingerprint.includes('contract')) return 'CONTRACT';
  if (fingerprint.includes('finance')) return 'NEWS';
  if (fingerprint.includes('manager')) return 'SOCIAL';
  if (fingerprint.includes('news')) return 'NEWS';
  if (fingerprint.includes('press')) return 'PRESS';
  if (fingerprint.includes('raise')) return 'PLAYER_RAISE';
  if (fingerprint.includes('starting')) return 'PLAYER_STARTING';
  return 'PLAYER_MORALE';
}

function inboxMessageFixture(overrides: Partial<ManagerInboxMessage>): ManagerInboxMessage {
  const now = new Date('2026-05-04T12:00:00.000Z');

  return {
    actionLabel: 'Traiter',
    body: 'Body',
    category: 'PLAYER_MORALE',
    clubId: 'club-1',
    createdAt: now,
    fingerprint: 'message',
    id: 'message',
    metadata: null,
    priority: 'MEDIUM',
    readAt: null,
    resolvedAt: null,
    responseChoices: ['REASSURE_PLAYER', 'ENCOURAGE_PLAYER', 'WARN_PLAYER', 'DISMISS_CONCERN', 'ARCHIVE'],
    source: 'Vestiaire',
    summary: 'Summary',
    title: 'Message',
    updatedAt: now,
    ...overrides,
  };
}

function unusedInteractiveRepositoryMethods() {
  return {
    async adjustPlayerMorale() {
      throw new Error('adjustPlayerMorale should not be called');
    },
    async createPlayerPromise() {
      throw new Error('createPlayerPromise should not be called');
    },
    async findMessageById() {
      throw new Error('findMessageById should not be called');
    },
    async listArchivedMessages() {
      return [];
    },
    async listPendingPlayerPromises() {
      return [];
    },
    async resolveMessageWithResponse() {
      throw new Error('resolveMessageWithResponse should not be called');
    },
    async updatePlayerPromiseStatus() {
      throw new Error('updatePlayerPromiseStatus should not be called');
    },
  };
}
