import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  assignWilayaCupKickoffTimes,
  isAlgeriaCupEligibleDivision,
  isRegionalCupEligibleDivision,
  isSectorCupEligibleDivision,
  planWilayaCupRound,
  resolveCupCompetitionForDivision,
  shouldRebuildScheduledTwoLeggedCup,
  WILAYA_CUP_FINAL_ROUND,
  isWilayaCupEligibleDivision,
  usesTwoLeggedCupTies,
} from '../src/modules/competitions/wilaya-cup.js';

const clubIds = Array.from({ length: 14 }, (_, index) => `club-${index + 1}`);

describe('wilaya cup planning', () => {
  it('draws seven first-round matches for fourteen clubs', () => {
    const fixtures = planWilayaCupRound({
      clubIds,
      round: 1,
      seed: 'season-2026:bejaia:wilaya-cup:1',
    });

    assert.equal(fixtures.length, 7);
    assert.equal(fixtures.every((fixture) => fixture.awayClubId && fixture.homeClubId), true);
    assert.equal(new Set(fixtures.flatMap((fixture) => [fixture.homeClubId, fixture.awayClubId])).size, 14);
    assert.deepEqual(fixtures.map((fixture) => fixture.cupRoundName), Array.from({ length: 7 }, () => 'Tour 1'));
  });

  it('adds one bye when seven winners need to become four quarter-finalists', () => {
    const fixtures = planWilayaCupRound({
      clubIds: clubIds.slice(0, 7),
      round: 2,
      seed: 'season-2026:bejaia:wilaya-cup:2',
    });
    const byes = fixtures.filter((fixture) => !fixture.awayClubId);
    const matches = fixtures.filter((fixture) => fixture.awayClubId);

    assert.equal(fixtures.length, 4);
    assert.equal(byes.length, 1);
    assert.equal(matches.length, 3);
    assert.equal(byes[0]?.status, 'PLAYED');
    assert.equal(byes[0]?.cupWinnerClubId, byes[0]?.homeClubId);
  });

  it('schedules the final round as a two-team final', () => {
    const fixtures = planWilayaCupRound({
      clubIds: ['club-a', 'club-b'],
      round: WILAYA_CUP_FINAL_ROUND,
      seed: 'season-2026:bejaia:wilaya-cup:final',
    });

    assert.equal(fixtures.length, 1);
    assert.equal(fixtures[0]?.cupRoundName, 'Finale');
    assert.equal(fixtures[0]?.homeClubId && fixtures[0]?.awayClubId ? true : false, true);
  });

  it('routes each division level to its own cup', () => {
    assert.equal(isAlgeriaCupEligibleDivision('NATIONAL1'), true);
    assert.equal(isAlgeriaCupEligibleDivision('NATIONAL2'), true);
    assert.equal(isAlgeriaCupEligibleDivision('NATIONAL3'), true);
    assert.equal(isAlgeriaCupEligibleDivision('D1'), true);
    assert.equal(isAlgeriaCupEligibleDivision('D2'), true);
    assert.equal(isAlgeriaCupEligibleDivision('REGIONAL'), false);
    assert.equal(isRegionalCupEligibleDivision('REGIONAL'), true);
    assert.equal(isRegionalCupEligibleDivision('SECTOR'), false);
    assert.equal(isSectorCupEligibleDivision('SECTOR'), true);
    assert.equal(isWilayaCupEligibleDivision('WILAYA'), true);
    assert.equal(resolveCupCompetitionForDivision('NATIONAL1'), 'ALGERIA_CUP');
    assert.equal(resolveCupCompetitionForDivision('REGIONAL'), 'REGIONAL_CUP');
    assert.equal(resolveCupCompetitionForDivision('SECTOR'), 'SECTOR_CUP');
    assert.equal(resolveCupCompetitionForDivision('WILAYA'), 'WILAYA_CUP');
  });

  it('moves a cup kickoff at least five hours away while staying between 14h and 23h local time', () => {
    const baseDate = new Date('2026-05-20T08:00:00.000Z');
    const scheduled = assignWilayaCupKickoffTimes({
      existingClubSchedules: [
        {
          clubId: 'club-1',
          scheduledAt: baseDate,
        },
      ],
      fixtures: [{
        awayClubId: 'club-2',
        cupRound: 1,
        cupRoundName: 'Tour 1',
        cupTieNumber: 1,
        cupWinnerClubId: null,
        homeClubId: 'club-1',
        status: 'SCHEDULED',
      }],
      roundBaseDate: baseDate,
    });

    const kickoff = scheduled[0]?.scheduledAt;
    assert.ok(kickoff);
    const localHour = kickoff.getUTCHours() + 1;
    assert.equal(Math.abs(kickoff.getTime() - baseDate.getTime()) >= 5 * 60 * 60 * 1000, true);
    assert.equal(localHour >= 14 && localHour <= 23, true);
  });

  it('keeps Coupe Algerie single-leg and local cups two-legged', () => {
    assert.equal(usesTwoLeggedCupTies('ALGERIA_CUP'), false);
    assert.equal(usesTwoLeggedCupTies('REGIONAL_CUP'), true);
    assert.equal(usesTwoLeggedCupTies('SECTOR_CUP'), true);
    assert.equal(usesTwoLeggedCupTies('WILAYA_CUP'), true);
  });

  it('rebuilds scheduled local cups when a club appears in two different first-round ties', () => {
    assert.equal(
      shouldRebuildScheduledTwoLeggedCup([
        {
          awayClubId: 'usoa',
          cupRound: 1,
          cupTieNumber: 1,
          homeClubId: 'irb-amizour',
          match: null,
          status: 'SCHEDULED',
        },
        {
          awayClubId: 'irb-amizour',
          cupRound: 1,
          cupTieNumber: 1,
          homeClubId: 'usoa',
          match: null,
          status: 'SCHEDULED',
        },
        {
          awayClubId: 'usoa',
          cupRound: 1,
          cupTieNumber: 2,
          homeClubId: 'jsk',
          match: null,
          status: 'SCHEDULED',
        },
        {
          awayClubId: 'jsk',
          cupRound: 1,
          cupTieNumber: 2,
          homeClubId: 'usoa',
          match: null,
          status: 'SCHEDULED',
        },
      ], 'WILAYA_CUP'),
      true,
    );
  });
});
