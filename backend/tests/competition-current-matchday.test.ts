import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  resolveManagerCurrentMatchday,
  resolveManagerNextFixture,
} from '../src/modules/competitions/competition.repository.js';

describe('resolveManagerCurrentMatchday', () => {
  it('uses the manager next championship fixture instead of the division global day', () => {
    const currentMatchday = resolveManagerCurrentMatchday(
      [
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 1,
          status: 'SCHEDULED',
        },
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 2,
          status: 'SCHEDULED',
        },
      ],
      2,
    );

    assert.equal(currentMatchday, 1);
  });

  it('advances only after the manager club has played its own day', () => {
    const currentMatchday = resolveManagerCurrentMatchday(
      [
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 1,
          status: 'PLAYED',
        },
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 2,
          status: 'SCHEDULED',
        },
      ],
      1,
    );

    assert.equal(currentMatchday, 2);
  });

  it('keeps a postponed manager fixture on its original matchday', () => {
    const currentMatchday = resolveManagerCurrentMatchday(
      [
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 1,
          status: 'POSTPONED',
        },
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 2,
          status: 'SCHEDULED',
        },
      ],
      2,
    );

    assert.equal(currentMatchday, 1);
  });
});

describe('resolveManagerNextFixture', () => {
  it('uses the manager current matchday instead of the division global day', () => {
    const nextFixture = resolveManagerNextFixture(
      [
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 1,
          status: 'SCHEDULED',
        },
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 2,
          status: 'SCHEDULED',
        },
      ],
      1,
    );

    assert.equal(nextFixture?.matchday, 1);
  });

  it('keeps postponed manager fixtures selectable as the next fixture', () => {
    const nextFixture = resolveManagerNextFixture(
      [
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 1,
          status: 'POSTPONED',
        },
        {
          competitionType: 'CHAMPIONSHIP',
          matchday: 2,
          status: 'SCHEDULED',
        },
      ],
      1,
    );

    assert.equal(nextFixture?.matchday, 1);
  });

  it('uses an earlier accepted friendly as the next fixture', () => {
    const nextFixture = resolveManagerNextFixture(
      [
        {
          competitionType: 'CHAMPIONSHIP',
          id: 'championship-1',
          matchday: 1,
          scheduledAt: new Date('2026-05-12T19:00:00.000Z'),
          status: 'SCHEDULED',
        },
        {
          competitionType: 'FRIENDLY',
          id: 'friendly-1',
          matchday: -1,
          scheduledAt: new Date('2026-05-06T20:30:00.000Z'),
          status: 'SCHEDULED',
        },
      ],
      1,
    );

    assert.equal(nextFixture?.id, 'friendly-1');
  });
});
