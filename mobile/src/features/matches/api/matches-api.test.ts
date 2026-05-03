import { matchPressConferenceResponseSchema, matchSimulationResultSchema } from './matches-api';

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

describe('matchPressConferenceResponseSchema', () => {
  it('parses the current pre-match press conference with three questions', () => {
    const parsed = matchPressConferenceResponseSchema.parse({
      conference: {
        fixture: {
          awayClubName: 'USM Akbou',
          awayScore: null,
          divisionName: 'Ligue Wilaya Béjaïa',
          homeClubName: 'JS Akbou',
          homeScore: null,
          id: 'fixture-1',
          managerClubName: 'JS Akbou',
          managerIsHome: true,
          matchday: 5,
          opponentClubName: 'USM Akbou',
          playedAt: null,
          scheduledAt: '2026-05-10T19:00:00.000Z',
          status: 'SCHEDULED',
        },
        importance: {
          label: 'match important',
          level: 'NORMAL',
          reasons: ['duel direct'],
        },
        questions: [
          { id: 'q1', prompt: 'Votre plan ?', stage: 'PRE_MATCH', topic: 'OWN_TEAM' },
          { id: 'q2', prompt: 'L’adversaire ?', stage: 'PRE_MATCH', topic: 'OPPONENT' },
          { id: 'q3', prompt: 'Un joueur clé ?', stage: 'PRE_MATCH', topic: 'OWN_PLAYER' },
        ],
        stage: 'PRE_MATCH',
        submitted: false,
      },
    });

    expect(parsed.conference?.questions).toHaveLength(3);
    expect(parsed.conference?.stage).toBe('PRE_MATCH');
  });
});
