import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { fixturesMatchClubSet } from '../src/modules/competitions/competition.repository.js';
import { generateDoubleRoundRobinFixtures, getScheduledAtForFixture } from '../src/modules/competitions/schedule-generator.js';

const clubIds = Array.from({ length: 14 }, (_, index) => `club-${index + 1}`);

describe('generateDoubleRoundRobinFixtures', () => {
  it('creates 26 matchdays and 182 matches for 14 clubs', () => {
    const fixtures = generateDoubleRoundRobinFixtures(clubIds);
    const playedFixtures = fixtures.filter((fixture) => fixture.homeClubId && fixture.awayClubId);
    const byeFixtures = fixtures.filter((fixture) => !fixture.homeClubId || !fixture.awayClubId);

    assert.equal(fixtures.length, 182);
    assert.equal(playedFixtures.length, 182);
    assert.equal(byeFixtures.length, 0);
    assert.equal(new Set(fixtures.map((fixture) => fixture.matchday)).size, 26);
    assert.equal(fixtures.filter((fixture) => fixture.matchday === 1).length, 7);
    assert.equal(playedFixtures.filter((fixture) => fixture.matchday === 1).length, 7);
    assert.equal(fixtures.filter((fixture) => fixture.matchday === 26).length, 7);
  });

  it('gives every club exactly 26 matches without self matches', () => {
    const fixtures = generateDoubleRoundRobinFixtures(clubIds);
    const counts = new Map(clubIds.map((clubId) => [clubId, 0]));

    for (const fixture of fixtures) {
      assert.ok(fixture.homeClubId);
      assert.ok(fixture.awayClubId);
      assert.notEqual(fixture.homeClubId, fixture.awayClubId);
      counts.set(fixture.homeClubId, (counts.get(fixture.homeClubId) ?? 0) + 1);
      counts.set(fixture.awayClubId, (counts.get(fixture.awayClubId) ?? 0) + 1);
    }

    for (const clubId of clubIds) {
      assert.equal(counts.get(clubId), 26);
    }
  });

  it('creates one home and one away pairing for every pair without duplicates', () => {
    const fixtures = generateDoubleRoundRobinFixtures(clubIds);
    const directedPairs = new Set<string>();
    const unorderedPairs = new Map<string, number>();

    for (const fixture of fixtures) {
      if (!fixture.homeClubId || !fixture.awayClubId) {
        continue;
      }

      const directed = `${fixture.homeClubId}->${fixture.awayClubId}`;
      assert.equal(directedPairs.has(directed), false);
      directedPairs.add(directed);

      const unordered = [fixture.homeClubId, fixture.awayClubId].sort().join('|');
      unorderedPairs.set(unordered, (unorderedPairs.get(unordered) ?? 0) + 1);
    }

    assert.equal(unorderedPairs.size, 91);
    for (const count of unorderedPairs.values()) {
      assert.equal(count, 2);
    }
  });

  it('supports smaller even groups for rollover-created divisions', () => {
    const smallGroupClubIds = Array.from({ length: 6 }, (_, index) => `club-${index + 1}`);
    const fixtures = generateDoubleRoundRobinFixtures(smallGroupClubIds);

    assert.equal(fixtures.length, 30);
    assert.equal(new Set(fixtures.map((fixture) => fixture.matchday)).size, 10);
    assert.equal(fixturesMatchClubSet(fixtures, smallGroupClubIds), true);
  });

  it('supports odd groups without creating blocking bye fixtures', () => {
    const oddGroupClubIds = Array.from({ length: 5 }, (_, index) => `club-${index + 1}`);
    const fixtures = generateDoubleRoundRobinFixtures(oddGroupClubIds);

    assert.equal(fixtures.length, 20);
    assert.equal(fixtures.some((fixture) => !fixture.homeClubId || !fixture.awayClubId), false);
    assert.equal(fixturesMatchClubSet(fixtures, oddGroupClubIds), true);
  });

  it('randomizes kickoff hours from noon to late evening except the final day', () => {
    const openingDayTimes = Array.from({ length: 7 }, (_, index) =>
      formatAlgiersTime(getScheduledAtForFixture(1, index)),
    );
    const finalDayTimes = Array.from({ length: 7 }, (_, index) =>
      formatAlgiersTime(getScheduledAtForFixture(26, index)),
    );
    const oldSequentialTimes = ['12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '21:00'];

    assert.notDeepEqual(openingDayTimes, oldSequentialTimes);
    assert.equal(new Set(openingDayTimes).size, 7);
    assert.equal(openingDayTimes.every(isBetweenNoonAndLateEvening), true);
    assert.equal(new Set(finalDayTimes).size, 1);
    assert.deepEqual(finalDayTimes, Array.from({ length: 7 }, () => '20:00'));
  });

  it('does not keep the first fixture of every day stuck in a predictable sequence', () => {
    const firstSlotTimes = Array.from({ length: 8 }, (_, index) =>
      formatAlgiersTime(getScheduledAtForFixture(index + 1, 0)),
    );

    assert.notDeepEqual(firstSlotTimes.slice(0, 5), ['12:00', '13:30', '15:00', '16:30', '18:00']);
    assert.equal(new Set(firstSlotTimes).size > 1, true);
    assert.equal(firstSlotTimes.every(isBetweenNoonAndLateEvening), true);
  });

  it('rejects a complete calendar when fixtures reference clubs outside the current division set', () => {
    const fixtures = generateDoubleRoundRobinFixtures(clubIds);
    const staleFixtures = fixtures.map((fixture, index) =>
      index === 0
        ? {
            ...fixture,
            homeClubId: 'stale-bot-club',
          }
        : fixture,
    );

    assert.equal(fixturesMatchClubSet(staleFixtures, clubIds), false);
    assert.equal(fixturesMatchClubSet(fixtures, clubIds), true);
  });
});

function formatAlgiersTime(date: Date) {
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    hour12: false,
    minute: '2-digit',
    timeZone: 'Africa/Algiers',
  }).format(date);
}

function isBetweenNoonAndLateEvening(time: string) {
  const [hour = '0', minute = '0'] = time.split(':');
  const totalMinutes = Number(hour) * 60 + Number(minute);

  return totalMinutes >= 12 * 60 && totalMinutes <= 23 * 60;
}
