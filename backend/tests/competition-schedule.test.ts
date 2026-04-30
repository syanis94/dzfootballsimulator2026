import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { generateDoubleRoundRobinFixtures } from '../src/modules/competitions/schedule-generator.js';

const clubIds = Array.from({ length: 14 }, (_, index) => `club-${index + 1}`);

describe('generateDoubleRoundRobinFixtures', () => {
  it('creates 26 matchdays and 182 fixtures for 14 clubs', () => {
    const fixtures = generateDoubleRoundRobinFixtures(clubIds);

    assert.equal(fixtures.length, 182);
    assert.equal(new Set(fixtures.map((fixture) => fixture.matchday)).size, 26);
    assert.equal(fixtures.filter((fixture) => fixture.matchday === 1).length, 7);
    assert.equal(fixtures.filter((fixture) => fixture.matchday === 26).length, 7);
  });

  it('gives every club exactly 26 matches without self matches', () => {
    const fixtures = generateDoubleRoundRobinFixtures(clubIds);
    const counts = new Map(clubIds.map((clubId) => [clubId, 0]));

    for (const fixture of fixtures) {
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
});
