import { AppError } from '../../http/app-error.js';
import {
  PRE_MATCH_FEATURED_PLAYER_MORALE_BOOST,
  PRE_MATCH_TEAM_MORALE_BOOST,
  getPostMatchConferenceClosesAt,
  getPreMatchConferenceClosesAt,
  isPostMatchConferenceOpen,
  isPreMatchConferenceOpen,
} from './match-interview.constants.js';
import {
  calculateMatchImportance,
  selectMatchInterviewQuestions,
} from './match-interview-question-bank.js';
import type {
  MatchInterviewAnswerInput,
  MatchInterviewArticleAnswer,
  MatchInterviewNewsPublisher,
  MatchInterviewQuestion,
  MatchInterviewRepository,
  MatchInterviewStage,
  MatchInterviewSubmitInput,
  PublicMatchPressConference,
} from './match-interview.types.js';

export class MatchInterviewService {
  constructor(
    private readonly repository: MatchInterviewRepository,
    private readonly newsPublisher: MatchInterviewNewsPublisher,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async getCurrentConference(userId: string): Promise<PublicMatchPressConference | null> {
    const pendingPostMatch = await this.repository.findPendingPostMatchFixtureForManager(userId);
    const nextFixture = await this.repository.findNextFixtureForManager(userId);
    if (
      pendingPostMatch &&
      isPostMatchConferenceOpen(pendingPostMatch.playedAt, this.clock(), nextFixture?.scheduledAt ?? null)
    ) {
      return toPublicConference(pendingPostMatch, 'POST_MATCH', false, this.clock(), nextFixture?.scheduledAt ?? null);
    }

    if (!nextFixture) {
      return null;
    }

    const submitted = await this.repository.hasSubmittedInterview(
      nextFixture.managerClubId,
      nextFixture.id,
      'PRE_MATCH',
    );

    return toPublicConference(nextFixture, 'PRE_MATCH', submitted, this.clock());
  }

  async submitInterview(userId: string, input: MatchInterviewSubmitInput) {
    const fixture = await this.repository.findFixtureForManager(userId, input.fixtureId);
    if (!fixture) {
      throw new AppError('Match introuvable pour cette conférence.', 404, 'MATCH_NOT_FOUND');
    }

    validateFixtureStage(fixture.hasFinishedMatch, input.stage);

    const alreadySubmitted = await this.repository.hasSubmittedInterview(
      fixture.managerClubId,
      fixture.id,
      input.stage,
    );
    if (alreadySubmitted) {
      throw new AppError(
        'Cette conférence de presse a déjà été publiée.',
        409,
        'MATCH_INTERVIEW_ALREADY_SUBMITTED',
      );
    }
    if (input.stage === 'PRE_MATCH' && !isPreMatchConferenceOpen(fixture.scheduledAt, this.clock())) {
      throw new AppError(
        'La conférence avant-match ferme 10 minutes avant le coup d’envoi.',
        409,
        'PRE_MATCH_CONFERENCE_CLOSED',
      );
    }
    const nextFixture = input.stage === 'POST_MATCH'
      ? await this.repository.findNextFixtureForManager(userId)
      : null;
    if (
      input.stage === 'POST_MATCH' &&
      !isPostMatchConferenceOpen(fixture.playedAt, this.clock(), nextFixture?.scheduledAt ?? null)
    ) {
      throw new AppError(
        'La conférence après-match est fermée.',
        409,
        'POST_MATCH_CONFERENCE_CLOSED',
      );
    }

    const selectedQuestions = selectMatchInterviewQuestions({
      fixture,
      importance: calculateMatchImportance(fixture),
      stage: input.stage,
    });
    const questionById = new Map(selectedQuestions.map((question) => [question.id, question.prompt]));
    const answers = normalizeAnswers(input.answers).map((answer) => {
      const question = questionById.get(answer.questionId);
      if (!question) {
        throw new AppError(
          'Une réponse cible une question qui ne fait pas partie de cette conférence.',
          400,
          'MATCH_INTERVIEW_UNKNOWN_QUESTION',
        );
      }

      return {
        answer: answer.answer,
        question,
        questionId: answer.questionId,
      };
    });

    const article = await this.newsPublisher.publishMatchInterview({
      answers,
      fixture,
      stage: input.stage,
    });

    if (input.stage === 'PRE_MATCH') {
      await this.repository.applyPreMatchMoraleBoost({
        clubId: fixture.managerClubId,
        featuredPlayerDelta: PRE_MATCH_FEATURED_PLAYER_MORALE_BOOST,
        featuredPlayerIds: findMentionedOwnPlayerIds(selectedQuestions, fixture),
        teamDelta: PRE_MATCH_TEAM_MORALE_BOOST,
      });
    }

    return article;
  }
}

export function toPublicConference(
  fixture: Parameters<typeof calculateMatchImportance>[0],
  stage: MatchInterviewStage,
  submitted = false,
  now = new Date(),
  nextScheduledAt?: Date | null,
): PublicMatchPressConference {
  const importance = calculateMatchImportance(fixture);
  const closesAt = stage === 'PRE_MATCH'
    ? getPreMatchConferenceClosesAt(fixture.scheduledAt)
    : getPostMatchConferenceClosesAt(fixture.playedAt, nextScheduledAt);

  return {
    canSubmit:
      !submitted &&
      (stage === 'POST_MATCH'
        ? isPostMatchConferenceOpen(fixture.playedAt, now, nextScheduledAt)
        : isPreMatchConferenceOpen(fixture.scheduledAt, now)),
    closesAt: closesAt?.toISOString() ?? null,
    fixture: {
      awayClubName: fixture.awayClubName,
      awayCrestUrl: fixture.awayCrestUrl,
      awayScore: fixture.awayScore,
      divisionName: fixture.divisionName,
      homeClubName: fixture.homeClubName,
      homeCrestUrl: fixture.homeCrestUrl,
      homeScore: fixture.homeScore,
      id: fixture.id,
      managerClubName: fixture.managerClubName,
      managerIsHome: fixture.managerIsHome,
      matchday: fixture.matchday,
      opponentClubName: fixture.opponentClubName,
      playedAt: fixture.playedAt?.toISOString() ?? null,
      scheduledAt: fixture.scheduledAt?.toISOString() ?? null,
      status: fixture.status,
    },
    importance,
    questions: selectMatchInterviewQuestions({
      fixture,
      importance,
      stage,
    }),
    stage,
    submitted,
  };
}

function findMentionedOwnPlayerIds(
  questions: MatchInterviewQuestion[],
  fixture: Parameters<typeof calculateMatchImportance>[0],
) {
  const featuredPlayer = fixture.ownPlayers.slice().sort((left, right) => right.overall - left.overall)[0];
  if (!featuredPlayer) {
    return [];
  }

  return questions.some(
    (question) => question.topic === 'OWN_PLAYER' && question.prompt.includes(featuredPlayer.name),
  )
    ? [featuredPlayer.id]
    : [];
}

function validateFixtureStage(hasFinishedMatch: boolean, stage: MatchInterviewStage) {
  if (stage === 'PRE_MATCH' && hasFinishedMatch) {
    throw new AppError('La conférence avant-match est fermée pour ce match.', 409, 'PRE_MATCH_CLOSED');
  }

  if (stage === 'POST_MATCH' && !hasFinishedMatch) {
    throw new AppError('La conférence après-match sera disponible après la rencontre.', 409, 'POST_MATCH_NOT_READY');
  }
}

function normalizeAnswers(answers: MatchInterviewAnswerInput[]): MatchInterviewArticleAnswer[] {
  if (answers.length !== 3) {
    throw new AppError('La conférence doit contenir exactement 3 réponses.', 400, 'MATCH_INTERVIEW_ANSWERS_REQUIRED');
  }

  const seenQuestionIds = new Set<string>();
  return answers.map((answer) => {
    const questionId = answer.questionId.trim();
    const trimmedAnswer = answer.answer.trim();

    if (!questionId || seenQuestionIds.has(questionId)) {
      throw new AppError('Chaque réponse doit cibler une question différente.', 400, 'MATCH_INTERVIEW_DUPLICATE_QUESTION');
    }
    if (trimmedAnswer.length < 2) {
      throw new AppError('Chaque réponse doit contenir au moins 2 caractères.', 400, 'MATCH_INTERVIEW_SHORT_ANSWER');
    }
    seenQuestionIds.add(questionId);

    return {
      answer: trimmedAnswer,
      question: `Question ${questionId}`,
      questionId,
    };
  });
}
