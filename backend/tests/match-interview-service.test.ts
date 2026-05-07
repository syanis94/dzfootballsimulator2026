import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import {
  MATCH_POST_QUESTION_BANK,
  MATCH_PRE_QUESTION_BANK,
  calculateMatchImportance,
  selectMatchInterviewQuestions,
} from '../src/modules/match-engine/match-interview-question-bank.js';
import { MatchInterviewService } from '../src/modules/match-engine/match-interview.service.js';
import type {
  MatchInterviewRepository,
  MatchInterviewFixtureContext,
} from '../src/modules/match-engine/match-interview.types.js';
import type { NewsService } from '../src/modules/news/news.service.js';

describe('match interview question bank', () => {
  it('keeps large before and after match question banks', () => {
    assert.equal(MATCH_PRE_QUESTION_BANK.length >= 100, true);
    assert.equal(MATCH_POST_QUESTION_BANK.length >= 100, true);
  });

  it('selects three deterministic pre-match questions from match context', () => {
    const first = selectMatchInterviewQuestions({
      fixture: baseFixture,
      importance: calculateMatchImportance(baseFixture),
      stage: 'PRE_MATCH',
    });
    const second = selectMatchInterviewQuestions({
      fixture: baseFixture,
      importance: calculateMatchImportance(baseFixture),
      stage: 'PRE_MATCH',
    });

    assert.equal(first.length, 3);
    assert.deepEqual(first, second);
    assert.equal(new Set(first.map((question) => question.topic)).size >= 2, true);
    assert.equal(first.some((question) => question.prompt.includes('Union de Béjaïa')), true);
    assert.equal(first.some((question) => question.prompt.includes('Mouloudia de Jijel')), true);
  });

  it('raises importance for late top-table fixtures', () => {
    const importance = calculateMatchImportance({
      ...baseFixture,
      managerStandingPosition: 2,
      matchday: 24,
      opponentStandingPosition: 1,
    });

    assert.equal(importance.level, 'HIGH');
    assert.ok(importance.reasons.includes('course au titre'));
  });
});

describe('MatchInterviewService', () => {
  it('returns pending post-match interview before the next pre-match conference', async () => {
    const repository = createInterviewRepository({ pendingPostFixture: playedFixture });
    const service = new MatchInterviewService(
      repository,
      createNewsPublisher(),
      () => new Date('2026-05-17T21:05:00.000Z'),
    );

    const conference = await service.getCurrentConference('manager-1');

    assert.equal(conference?.stage, 'POST_MATCH');
    assert.equal(conference?.fixture.id, 'fixture-played');
    assert.equal(conference?.questions.length, 3);
  });

  it('keeps post-match conference open until end of day when the next fixture is not the same day', async () => {
    const repository = createInterviewRepository({
      nextFixture: {
        ...baseFixture,
        id: 'fixture-next-day',
        scheduledAt: new Date('2026-05-18T19:00:00.000Z'),
      },
      pendingPostFixture: playedFixture,
    });
    const service = new MatchInterviewService(
      repository,
      createNewsPublisher(),
      () => new Date('2026-05-17T22:30:00.000Z'),
    );

    const conference = await service.getCurrentConference('manager-1');

    assert.equal(conference?.stage, 'POST_MATCH');
    assert.equal(conference?.closesAt, '2026-05-17T22:59:59.999Z');
  });

  it('closes post-match conference after one hour when another fixture is later the same day', async () => {
    const repository = createInterviewRepository({
      nextFixture: {
        ...baseFixture,
        id: 'fixture-same-day',
        scheduledAt: new Date('2026-05-17T22:30:00.000Z'),
      },
      pendingPostFixture: playedFixture,
    });
    const service = new MatchInterviewService(
      repository,
      createNewsPublisher(),
      () => new Date('2026-05-17T22:01:00.000Z'),
    );

    const conference = await service.getCurrentConference('manager-1');

    assert.equal(conference?.stage, 'PRE_MATCH');
    assert.equal(conference?.fixture.id, 'fixture-same-day');
  });

  it('closes the pre-match conference ten minutes before kickoff', async () => {
    const repository = createInterviewRepository({ nextFixture: baseFixture });
    const service = new MatchInterviewService(
      repository,
      createNewsPublisher(),
      () => new Date('2026-05-17T18:51:00.000Z'),
    );

    const conference = await service.getCurrentConference('manager-1');

    assert.equal(conference?.stage, 'PRE_MATCH');
    assert.equal(conference?.submitted, false);
    assert.equal(conference?.canSubmit, false);
    assert.equal(conference?.closesAt, '2026-05-17T18:50:00.000Z');
  });

  it('publishes manager match answers into league news', async () => {
    const newsCalls: unknown[] = [];
    const repository = createInterviewRepository({ nextFixture: baseFixture });
    const service = new MatchInterviewService(repository, createNewsPublisher(newsCalls));
    const questions = selectMatchInterviewQuestions({
      fixture: baseFixture,
      importance: calculateMatchImportance(baseFixture),
      stage: 'PRE_MATCH',
    });

    const article = await service.submitInterview('manager-1', {
      answers: [
        { answer: 'Nous allons jouer avec ambition.', questionId: questions[0].id },
        { answer: 'Leur attaque demande beaucoup de vigilance.', questionId: questions[1].id },
        { answer: 'Nos cadres doivent guider le groupe.', questionId: questions[2].id },
      ],
      fixtureId: 'fixture-1',
      stage: 'PRE_MATCH',
    });

    assert.equal(article.id, 'article-1');
    assert.equal(newsCalls.length, 1);
    assert.deepEqual(newsCalls[0], {
      answers: [
        {
          answer: 'Nous allons jouer avec ambition.',
          question: questions[0].prompt,
          questionId: questions[0].id,
        },
        {
          answer: 'Leur attaque demande beaucoup de vigilance.',
          question: questions[1].prompt,
          questionId: questions[1].id,
        },
        {
          answer: 'Nos cadres doivent guider le groupe.',
          question: questions[2].prompt,
          questionId: questions[2].id,
        },
      ],
      fixture: baseFixture,
      stage: 'PRE_MATCH',
    });
    assert.deepEqual(repository.moraleBoosts, [
      {
        clubId: 'home-club',
        featuredPlayerDelta: 2,
        featuredPlayerIds: getExpectedMentionedOwnPlayerIds(questions),
        teamDelta: 1,
      },
    ]);
  });

  it('rejects pre-match answers after the cutoff and does not boost morale', async () => {
    const repository = createInterviewRepository({ nextFixture: baseFixture });
    const service = new MatchInterviewService(
      repository,
      createNewsPublisher(),
      () => new Date('2026-05-17T18:51:00.000Z'),
    );
    const questions = selectMatchInterviewQuestions({
      fixture: baseFixture,
      importance: calculateMatchImportance(baseFixture),
      stage: 'PRE_MATCH',
    });

    await assert.rejects(
      () =>
        service.submitInterview('manager-1', {
          answers: [
            { answer: 'Réponse un', questionId: questions[0].id },
            { answer: 'Réponse deux', questionId: questions[1].id },
            { answer: 'Réponse trois', questionId: questions[2].id },
          ],
          fixtureId: 'fixture-1',
          stage: 'PRE_MATCH',
        }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.code, 'PRE_MATCH_CONFERENCE_CLOSED');
        return true;
      },
    );
    assert.deepEqual(repository.moraleBoosts, []);
  });

  it('rejects answers that do not match the server-selected questions', async () => {
    const questions = selectMatchInterviewQuestions({
      fixture: baseFixture,
      importance: calculateMatchImportance(baseFixture),
      stage: 'PRE_MATCH',
    });
    const service = new MatchInterviewService(
      createInterviewRepository({ nextFixture: baseFixture }),
      createNewsPublisher(),
    );

    await assert.rejects(
      () =>
        service.submitInterview('manager-1', {
          answers: [
            { answer: 'Réponse un', questionId: questions[0].id },
            { answer: 'Réponse deux', questionId: questions[1].id },
            { answer: 'Réponse trois', questionId: 'question-inventee' },
          ],
          fixtureId: 'fixture-1',
          stage: 'PRE_MATCH',
        }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.code, 'MATCH_INTERVIEW_UNKNOWN_QUESTION');
        return true;
      },
    );
  });

  it('rejects duplicate match interviews for the same stage', async () => {
    const service = new MatchInterviewService(
      createInterviewRepository({ hasSubmitted: true, nextFixture: baseFixture }),
      createNewsPublisher(),
    );

    await assert.rejects(
      () =>
        service.submitInterview('manager-1', {
          answers: [
            { answer: 'Réponse un', questionId: 'q1' },
            { answer: 'Réponse deux', questionId: 'q2' },
            { answer: 'Réponse trois', questionId: 'q3' },
          ],
          fixtureId: 'fixture-1',
          stage: 'PRE_MATCH',
        }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.code, 'MATCH_INTERVIEW_ALREADY_SUBMITTED');
        return true;
      },
    );
  });
});

const baseFixture: MatchInterviewFixtureContext = {
  awayClubId: 'away-club',
  awayClubName: 'Mouloudia de Jijel',
  awayManagerName: 'Coach Jijel',
  awayScore: null,
  awayTeamOverall: 61,
  divisionId: 'division-1',
  divisionName: 'Ligue Wilaya Béjaïa',
  hasFinishedMatch: false,
  homeClubId: 'home-club',
  homeClubName: 'Union de Béjaïa',
  homeManagerName: 'Manager DZ',
  homeScore: null,
  homeTeamOverall: 66,
  id: 'fixture-1',
  managerClubId: 'home-club',
  managerClubName: 'Union de Béjaïa',
  managerIsHome: true,
  managerName: 'Manager DZ',
  managerStandingPosition: 2,
  matchday: 12,
  opponentClubId: 'away-club',
  opponentClubName: 'Mouloudia de Jijel',
  opponentPlayers: [
    { id: 'away-player-1', name: 'Karim Jijel', overall: 68, position: 'ST' },
  ],
  opponentStandingPosition: 4,
  ownPlayers: [
    { id: 'home-player-1', name: 'Amine Béjaïa', overall: 71, position: 'CM' },
  ],
  playedAt: null,
  scheduledAt: new Date('2026-05-17T19:00:00.000Z'),
  seasonId: 'season-1',
  stats: null,
  status: 'SCHEDULED',
};

const playedFixture: MatchInterviewFixtureContext = {
  ...baseFixture,
  awayScore: 1,
  hasFinishedMatch: true,
  homeScore: 2,
  id: 'fixture-played',
  playedAt: new Date('2026-05-17T20:55:00.000Z'),
  stats: {
    away: { fouls: 10, injuries: 0, possession: 46, redCards: 0, shots: 8, shotsOnTarget: 3, xG: 0.8, yellowCards: 2 },
    home: { fouls: 8, injuries: 0, possession: 54, redCards: 0, shots: 13, shotsOnTarget: 6, xG: 1.9, yellowCards: 1 },
  },
  status: 'PLAYED',
};

function createInterviewRepository(options: {
  hasSubmitted?: boolean;
  nextFixture?: MatchInterviewFixtureContext | null;
  pendingPostFixture?: MatchInterviewFixtureContext | null;
} = {}): MatchInterviewRepository & {
  moraleBoosts: Array<{
    clubId: string;
    featuredPlayerDelta: number;
    featuredPlayerIds: string[];
    teamDelta: number;
  }>;
} {
  const moraleBoosts: Array<{
    clubId: string;
    featuredPlayerDelta: number;
    featuredPlayerIds: string[];
    teamDelta: number;
  }> = [];

  return {
    moraleBoosts,
    async applyPreMatchMoraleBoost(input) {
      moraleBoosts.push(input);
    },
    async findFixtureForManager(_userId, fixtureId) {
      const fixtures = [options.nextFixture, options.pendingPostFixture].filter(Boolean);
      return fixtures.find((fixture) => fixture?.id === fixtureId) ?? null;
    },
    async findNextFixtureForManager() {
      return options.nextFixture ?? baseFixture;
    },
    async findPendingPostMatchFixtureForManager() {
      return options.pendingPostFixture ?? null;
    },
    async hasSubmittedInterview() {
      return options.hasSubmitted ?? false;
    },
  };
}

function getExpectedMentionedOwnPlayerIds(questions: ReturnType<typeof selectMatchInterviewQuestions>) {
  return questions.some((question) => question.topic === 'OWN_PLAYER' && question.prompt.includes('Amine Béjaïa'))
    ? ['home-player-1']
    : [];
}

function createNewsPublisher(calls: unknown[] = []) {
  return {
    async publishMatchInterview(input) {
      calls.push(input);
      return {
        body: 'Article',
        clubId: 'home-club',
        createdAt: new Date('2026-05-01T10:00:00.000Z'),
        divisionId: 'division-1',
        id: 'article-1',
        managerName: 'Manager DZ',
        payload: null,
        source: 'El Heddaf',
        summary: 'Résumé',
        title: 'Titre',
        type: input.stage === 'PRE_MATCH' ? 'PRE_MATCH_INTERVIEW' : 'POST_MATCH_INTERVIEW',
      };
    },
  } satisfies Pick<NewsService, 'publishMatchInterview'>;
}
