import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  planPromotionRelegation,
  rankStandings,
} from '../src/modules/seasons/promotion-relegation.js';

describe('promotion and relegation planning', () => {
  it('promotes the top three and relegates the bottom three in regular divisions', () => {
    const movements = planPromotionRelegation({
      divisionId: 'regional-1',
      level: 'REGIONAL',
      standings: buildStandings(14),
    });

    assert.deepEqual(
      movements.filter((movement) => movement.movement === 'PROMOTED').map((movement) => movement.clubId),
      ['club-1', 'club-2', 'club-3'],
    );
    assert.deepEqual(
      movements.filter((movement) => movement.movement === 'RELEGATED').map((movement) => movement.clubId),
      ['club-12', 'club-13', 'club-14'],
    );
    assert.equal(movements.find((movement) => movement.clubId === 'club-1')?.targetLevel, 'NATIONAL3');
    assert.equal(movements.find((movement) => movement.clubId === 'club-14')?.targetLevel, 'WILAYA');
    assert.equal(movements.find((movement) => movement.clubId === 'club-7')?.targetLevel, 'REGIONAL');
  });

  it('keeps Wilaya clubs safe from relegation while promoting the top three', () => {
    const movements = planPromotionRelegation({
      divisionId: 'wilaya-1',
      level: 'WILAYA',
      standings: buildStandings(14),
    });

    assert.deepEqual(
      movements.filter((movement) => movement.movement === 'PROMOTED').map((movement) => movement.clubId),
      ['club-1', 'club-2', 'club-3'],
    );
    assert.equal(movements.some((movement) => movement.movement === 'RELEGATED'), false);
    assert.equal(movements.find((movement) => movement.clubId === 'club-14')?.targetLevel, 'WILAYA');
  });

  it('keeps Nationale 1 clubs blocked from promotion while relegating the bottom three', () => {
    const movements = planPromotionRelegation({
      divisionId: 'national-1',
      level: 'NATIONAL1',
      standings: buildStandings(14),
    });

    assert.equal(movements.some((movement) => movement.movement === 'PROMOTED'), false);
    assert.deepEqual(
      movements.filter((movement) => movement.movement === 'RELEGATED').map((movement) => movement.clubId),
      ['club-12', 'club-13', 'club-14'],
    );
    assert.equal(movements.find((movement) => movement.clubId === 'club-1')?.targetLevel, 'NATIONAL1');
    assert.equal(movements.find((movement) => movement.clubId === 'club-14')?.targetLevel, 'NATIONAL2');
  });

  it('ranks tied clubs by points, goal difference, goals scored, then club name', () => {
    const ranked = rankStandings([
      standing('club-z', 'Zeta', 20, 4, 9),
      standing('club-a', 'Atlas', 20, 4, 9),
      standing('club-b', 'Bordj', 20, 4, 7),
      standing('club-c', 'Chlef', 20, 2, 12),
    ]);

    assert.deepEqual(
      ranked.map((row) => row.clubId),
      ['club-a', 'club-z', 'club-b', 'club-c'],
    );
    assert.deepEqual(
      ranked.map((row) => row.position),
      [1, 2, 3, 4],
    );
  });
});

function buildStandings(count: number) {
  return Array.from({ length: count }, (_, index) =>
    standing(`club-${index + 1}`, `Club ${String(index + 1).padStart(2, '0')}`, count - index, count - index, count - index),
  );
}

function standing(
  clubId: string,
  clubName: string,
  points: number,
  goalDifference: number,
  goalsFor: number,
) {
  return {
    clubId,
    clubName,
    goalDifference,
    goalsFor,
    points,
  };
}
