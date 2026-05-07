import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isOptionalClubTrophyTableError,
  resolveClubProfileManagerName,
} from '../src/modules/clubs/club-profile.repository.js';
import { buildClubProfileStats } from '../src/modules/clubs/club-profile.service.js';

describe('buildClubProfileStats', () => {
  it('aggregates results, goals, cards and form for one club', () => {
    const stats = buildClubProfileStats('club-1', [
      {
        awayClubId: 'club-2',
        awayScore: 1,
        competitionType: 'CHAMPIONSHIP',
        events: [{ clubId: 'club-1', type: 'YELLOW_CARD' }],
        homeClubId: 'club-1',
        homeScore: 2,
      },
      {
        awayClubId: 'club-1',
        awayScore: 0,
        competitionType: 'WILAYA_CUP',
        events: [{ clubId: 'club-1', type: 'RED_CARD' }],
        homeClubId: 'club-3',
        homeScore: 0,
      },
      {
        awayClubId: 'club-4',
        awayScore: 3,
        competitionType: 'FRIENDLY',
        events: [{ clubId: 'club-4', type: 'YELLOW_CARD' }],
        homeClubId: 'club-1',
        homeScore: 1,
      },
    ]);

    assert.deepEqual(stats, {
      championshipMatches: 1,
      cleanSheets: 1,
      cupMatches: 1,
      drawn: 1,
      form: ['V', 'N', 'D'],
      friendlyMatches: 1,
      goalDifference: -1,
      goalsAgainst: 4,
      goalsFor: 3,
      lost: 1,
      matches: 3,
      redCards: 1,
      won: 1,
      yellowCards: 1,
    });
  });
});

describe('isOptionalClubTrophyTableError', () => {
  it('treats a missing ClubTrophy table as optional profile data', () => {
    assert.equal(isOptionalClubTrophyTableError({ code: 'P2021' }), true);
    assert.equal(isOptionalClubTrophyTableError({ code: 'P2002' }), false);
    assert.equal(isOptionalClubTrophyTableError(new Error('boom')), false);
  });
});

describe('resolveClubProfileManagerName', () => {
  it('uses the real owner manager name for human clubs', () => {
    assert.equal(
      resolveClubProfileManagerName({
        managerName: null,
        owner: {
          managerName: 'Coach Karim',
        },
      }),
      'Coach Karim',
    );
  });

  it('keeps the bot manager name when there is no owner', () => {
    assert.equal(
      resolveClubProfileManagerName({
        managerName: 'Manager Bot',
        owner: null,
      }),
      'Manager Bot',
    );
  });
});
