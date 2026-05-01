import { matchSimulationResultSchema } from './matches-api';

describe('matchSimulationResultSchema', () => {
  it('keeps the score, stats and events returned by the simulation API', () => {
    const parsed = matchSimulationResultSchema.parse({
      events: [
        {
          clubId: 'home-club',
          description: 'Amizour FC ouvre le score.',
          minute: 34,
          playerId: 'player-1',
          type: 'GOAL',
        },
      ],
      fixtureId: 'fixture-1',
      matchId: 'match-1',
      matchday: 1,
      playerRatings: [
        {
          clubId: 'home-club',
          playerId: 'player-1',
          rating: 7.4,
        },
      ],
      score: {
        away: 0,
        home: 1,
      },
      stats: {
        away: {
          fouls: 11,
          injuries: 0,
          possession: 46,
          redCards: 0,
          shots: 7,
          shotsOnTarget: 2,
          xG: 0.8,
          yellowCards: 2,
        },
        home: {
          fouls: 9,
          injuries: 0,
          possession: 54,
          redCards: 0,
          shots: 12,
          shotsOnTarget: 5,
          xG: 1.7,
          yellowCards: 1,
        },
      },
    });

    expect(parsed.score.home).toBe(1);
    expect(parsed.stats.home.xG).toBe(1.7);
    expect(parsed.events[0]?.type).toBe('GOAL');
  });
});
