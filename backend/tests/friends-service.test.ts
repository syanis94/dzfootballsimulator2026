import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import { FriendsService } from '../src/modules/friends/friends.service.js';

function createService(repository: Record<string, unknown>) {
  return new FriendsService(repository as never);
}

describe('FriendsService', () => {
  it('rejects friendly challenges against clubs that are not owned by an accepted friend', async () => {
    const service = createService({
      async areFriends() {
        return false;
      },
      async countPendingChallengesSent() {
        return 0;
      },
      async createFriendlyChallenge() {
        throw new Error('challenge should not be created');
      },
      async getClubById() {
        return {
          id: 'club-rival',
          name: 'Rival Club',
          ownerId: 'user-rival',
        };
      },
      async getClubByUserId() {
        return {
          id: 'club-me',
        };
      },
      async findFixturesNearClubs() {
        return [];
      },
    });

    await assert.rejects(
      () => service.createFriendlyChallenge('user-1', { friendClubId: 'club-rival' } as never),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.code, 'NOT_FRIENDS');
        return true;
      },
    );
  });

  it('passes the requested schedule and venue when creating a challenge for a friend', async () => {
    let capturedInput: { scheduledAt?: Date; venue?: string } | null = null;

    const service = createService({
      async areFriends() {
        return true;
      },
      async countPendingChallengesSent() {
        return 0;
      },
      async createFriendlyChallenge(
        _challengerClubId: string,
        _challengedClubId: string,
        _expiresAt: Date,
        input?: { scheduledAt?: Date; venue?: string },
      ) {
        capturedInput = input ?? null;
        return {
          challengedClub: { id: 'club-friend', name: 'Friend FC', ownerId: 'user-2' },
          challengedClubId: 'club-friend',
          challengerClub: { id: 'club-me', name: 'DZ United', ownerId: 'user-1' },
          challengerClubId: 'club-me',
          createdAt: new Date('2026-05-05T12:00:00.000Z'),
          expiresAt: new Date('2026-05-06T12:00:00.000Z'),
          fixtureId: null,
          id: 'challenge-1',
          scheduledAt: input?.scheduledAt ?? null,
          status: 'PENDING',
          updatedAt: new Date('2026-05-05T12:00:00.000Z'),
          venue: input?.venue ?? 'HOME',
        };
      },
      async getClubById() {
        return {
          id: 'club-friend',
          name: 'Friend FC',
          ownerId: 'user-2',
        };
      },
      async getClubByUserId() {
        return {
          id: 'club-me',
        };
      },
      async findFixturesNearClubs() {
        return [];
      },
    });

    const challenge = await service.createFriendlyChallenge('user-1', {
      friendClubId: 'club-friend',
      scheduledAt: '2026-05-12T20:30:00.000Z',
      venue: 'AWAY',
    } as never);

    assert.notEqual(capturedInput, null);
    const recordedInput = capturedInput as unknown as { scheduledAt?: Date; venue?: string };
    assert.equal(recordedInput.scheduledAt?.toISOString(), '2026-05-12T20:30:00.000Z');
    assert.equal(recordedInput.venue, 'AWAY');
    assert.equal(challenge.scheduledAt, '2026-05-12T20:30:00.000Z');
    assert.equal(challenge.venue, 'AWAY');
  });

  it('rejects a friendly challenge scheduled within two hours of an existing match', async () => {
    let createCalled = false;
    const service = createService({
      async areFriends() {
        return true;
      },
      async countPendingChallengesSent() {
        return 0;
      },
      async createFriendlyChallenge() {
        createCalled = true;
        throw new Error('challenge should not be created');
      },
      async findFixturesNearClubs() {
        return [{
          awayClubName: 'Rival FC',
          homeClubName: 'DZ United',
          id: 'fixture-1',
          scheduledAt: new Date('2026-05-12T19:00:00.000Z'),
        }];
      },
      async getClubById() {
        return {
          id: 'club-friend',
          name: 'Friend FC',
          ownerId: 'user-2',
        };
      },
      async getClubByUserId() {
        return {
          id: 'club-me',
        };
      },
    });

    await assert.rejects(
      () => service.createFriendlyChallenge('user-1', {
        friendClubId: 'club-friend',
        scheduledAt: '2026-05-12T20:30:00.000Z',
      } as never),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.code, 'FRIENDLY_CHALLENGE_TOO_CLOSE_TO_MATCH');
        return true;
      },
    );
    assert.equal(createCalled, false);
  });

  it('rejects accepting a friendly challenge if the slot became too close to another match', async () => {
    let respondCalled = false;
    const service = createService({
      async findFixturesNearClubs() {
        return [{
          awayClubName: 'Rival FC',
          homeClubName: 'DZ United',
          id: 'fixture-1',
          scheduledAt: new Date('2026-05-12T19:00:00.000Z'),
        }];
      },
      async getChallengeById() {
        return {
          challengedClub: { id: 'club-friend', name: 'Friend FC', ownerId: 'user-2' },
          challengedClubId: 'club-friend',
          challengerClub: { id: 'club-me', name: 'DZ United', ownerId: 'user-1' },
          challengerClubId: 'club-me',
          createdAt: new Date('2026-05-05T12:00:00.000Z'),
          expiresAt: new Date('2026-05-13T12:00:00.000Z'),
          fixtureId: null,
          id: 'challenge-1',
          scheduledAt: new Date('2026-05-12T20:30:00.000Z'),
          status: 'PENDING',
          venue: 'HOME',
        };
      },
      async getClubByUserId() {
        return {
          id: 'club-friend',
        };
      },
      async respondToChallenge() {
        respondCalled = true;
        throw new Error('challenge should not be accepted');
      },
    });

    await assert.rejects(
      () => service.respondToChallenge('challenge-1', 'user-2', true),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.code, 'FRIENDLY_CHALLENGE_TOO_CLOSE_TO_MATCH');
        return true;
      },
    );
    assert.equal(respondCalled, false);
  });
});
