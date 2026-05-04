import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import { ClubService } from '../src/modules/clubs/club.service.js';
import type { Club, ClubRepository } from '../src/modules/clubs/club.types.js';

function createMemoryClubService() {
  const clubs = new Map<string, Club>();
  let sequence = 0;

  const repository: ClubRepository = {
    async createForUser(userId, input) {
      sequence += 1;
      const club: Club = {
        divisionId: 'lw-16-2026-g1',
        divisionName: 'Ligue Wilaya Alger - Groupe 1',
        id: `club-${sequence}`,
        kind: 'HUMAN',
        needsInterview: true,
        ownerId: userId,
        previousBotName: 'USM Bab Ezzouar',
        regionName: 'Nord-Centre',
        sector: 'NORD',
        squadAverageOverall: 62,
        teamOverall: 64,
        ...input,
        createdAt: new Date('2026-04-28T20:00:00.000Z'),
        updatedAt: new Date('2026-04-28T20:00:00.000Z'),
      };
      clubs.set(userId, club);
      return club;
    },
    async findByOwnerId(userId) {
      return clubs.get(userId) ?? null;
    },
    async updateForOwnerId(userId, input) {
      const club = clubs.get(userId);
      if (!club) {
        return null;
      }
      const updatedClub: Club = {
        ...club,
        ...input,
        updatedAt: new Date('2026-05-03T12:00:00.000Z'),
      };
      clubs.set(userId, updatedClub);
      return updatedClub;
    },
  };

  return new ClubService(repository);
}

const clubInput = {
  awayKitId: 'away-03',
  city: 'Bab Ezzouar',
  crestId: 'crest-04',
  homeKitId: 'home-02',
  stadiumName: 'Stade El Moudjahid',
  ultrasName: 'Ultras El Khadra',
  wilaya: 'Alger',
  name: 'DZ United',
};

describe('ClubService', () => {
  it('returns no club when the connected manager has not created one yet', async () => {
    const service = createMemoryClubService();

    const club = await service.getMyClub('user-1');

    assert.equal(club, null);
  });

  it('creates the first club for the connected manager', async () => {
    const service = createMemoryClubService();

    const club = await service.createMyClub('user-1', clubInput);

    assert.equal(club.id, 'club-1');
    assert.equal(club.name, 'DZ United');
    assert.equal(club.wilaya, 'Alger');
    assert.equal(club.divisionId, 'lw-16-2026-g1');
    assert.equal(club.kind, 'HUMAN');
    assert.equal(club.needsInterview, true);
    assert.equal(club.previousBotName, 'USM Bab Ezzouar');
    assert.equal(club.teamOverall, 64);
    assert.equal(club.squadAverageOverall, 62);
    assert.equal(club.foundedAt, '2026-04-28T20:00:00.000Z');
    assert.equal(club.divisionName, 'Ligue Wilaya Alger - Groupe 1');
  });

  it('prevents creating a second club for the same manager', async () => {
    const service = createMemoryClubService();
    await service.createMyClub('user-1', clubInput);

    await assert.rejects(() => service.createMyClub('user-1', clubInput), (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.statusCode, 409);
      return true;
    });
  });

  it('updates the connected manager club identity and visuals', async () => {
    const service = createMemoryClubService();
    await service.createMyClub('user-1', clubInput);

    const club = await service.updateMyClub('user-1', {
      awayKitId: ' away-07 ',
      crestId: ' crest-09 ',
      homeKitId: ' home-04 ',
      name: '  JS Akbou  ',
      stadiumName: ' Stade Akbou ',
      ultrasName: ' Ultras Soummam ',
    });

    assert.equal(club.id, 'club-1');
    assert.equal(club.name, 'JS Akbou');
    assert.equal(club.stadiumName, 'Stade Akbou');
    assert.equal(club.ultrasName, 'Ultras Soummam');
    assert.equal(club.crestId, 'crest-09');
    assert.equal(club.homeKitId, 'home-04');
    assert.equal(club.awayKitId, 'away-07');
    assert.equal(club.city, 'Bab Ezzouar');
    assert.equal(club.wilaya, 'Alger');
  });

  it('rejects club updates when the connected manager has no club', async () => {
    const service = createMemoryClubService();

    await assert.rejects(
      () =>
        service.updateMyClub('user-1', {
          awayKitId: 'away-07',
          crestId: 'crest-09',
          homeKitId: 'home-04',
          name: 'JS Akbou',
          stadiumName: 'Stade Akbou',
          ultrasName: 'Ultras Soummam',
        }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.statusCode, 404);
        assert.equal(error.code, 'CLUB_NOT_FOUND');
        return true;
      },
    );
  });

  it('exposes when the first manager interview is already completed', async () => {
    const club: Club = {
      awayKitId: 'away-03',
      city: 'Bab Ezzouar',
      createdAt: new Date('2026-04-28T20:00:00.000Z'),
      crestId: 'crest-04',
      divisionId: 'lw-16-2026-g1',
      homeKitId: 'home-02',
      id: 'club-1',
      kind: 'HUMAN',
      name: 'DZ United',
      needsInterview: false,
      ownerId: 'user-1',
      previousBotName: null,
      regionName: 'Nord-Centre',
      sector: 'NORD',
      squadAverageOverall: 62,
      stadiumName: 'Stade El Moudjahid',
      teamOverall: 64,
      ultrasName: 'Ultras El Khadra',
      updatedAt: new Date('2026-04-28T20:00:00.000Z'),
      wilaya: 'Alger',
    };
    const service = new ClubService({
      async createForUser() {
        return club;
      },
      async findByOwnerId() {
        return club;
      },
      async updateForOwnerId() {
        return club;
      },
    });

    const result = await service.getMyClub('user-1');

    assert.equal(result?.needsInterview, false);
  });
});
