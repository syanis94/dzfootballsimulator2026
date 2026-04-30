import { mySeasonSchema } from './competitions-api';

describe('mySeasonSchema', () => {
  it('keeps the scheduled matches returned by the API', () => {
    const parsed = mySeasonSchema.parse({
      currentMatchday: 1,
      division: {
        clubCount: 14,
        code: 'dz-d1-2026',
        id: 'division-1',
        level: 'D1',
        name: 'Division DZ 1',
      },
      nextMatch: {
        awayClubName: 'USM Casbah',
        homeClubName: 'DZ United',
        id: 'fixture-1',
        matchday: 1,
      },
      scheduledMatches: [
        {
          awayClubName: 'USM Casbah',
          homeClubName: 'DZ United',
          id: 'fixture-1',
          matchday: 1,
        },
        {
          awayClubName: 'CR Belcourt',
          homeClubName: 'DZ United',
          id: 'fixture-2',
          matchday: 2,
        },
      ],
      season: {
        code: 'season-2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings: [],
    });

    expect(parsed.scheduledMatches).toEqual([
      {
        awayClubName: 'USM Casbah',
        homeClubName: 'DZ United',
        id: 'fixture-1',
        matchday: 1,
      },
      {
        awayClubName: 'CR Belcourt',
        homeClubName: 'DZ United',
        id: 'fixture-2',
        matchday: 2,
      },
    ]);
  });
});
