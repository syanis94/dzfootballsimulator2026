import { AppError } from '../../http/app-error.js';
import { emitLeagueNewsArticle } from '../../realtime/news-realtime.js';
import type {
  ElHeddafInterviewInput,
  LeagueNewsArticle,
  LeagueNewsArticleType,
  NewsClubContext,
  NewsRepository,
} from './news.types.js';

const ARTICLE_SOURCE = 'El Heddaf';

type MatchInterviewStage = 'POST_MATCH' | 'PRE_MATCH';
type MatchInterviewArticleAnswer = {
  answer: string;
  question: string;
  questionId: string;
};
type MatchInterviewNewsFixture = {
  awayClubName: string;
  awayScore: number | null;
  divisionId: string;
  divisionName: string;
  homeClubName: string;
  homeScore: number | null;
  id: string;
  managerClubId: string;
  managerClubName: string;
  managerName: string;
  matchday: number;
  opponentClubName: string;
};

export class NewsService {
  constructor(private readonly repository: NewsRepository) {}

  async submitElHeddafInterview(
    userId: string,
    input: ElHeddafInterviewInput,
  ): Promise<LeagueNewsArticle> {
    const context = await this.repository.findClubContextByOwnerId(userId);
    if (!context) {
      throw new AppError('Aucun club avec division active pour publier cette interview.', 404, 'CLUB_NOT_FOUND');
    }

    const article = buildElHeddafArticle(context, normalizeInterviewInput(input));
    return this.createAndEmitArticle({
      ...article,
      clubId: context.clubId,
      divisionId: context.divisionId,
      managerName: context.managerName,
      payload: {
        clubName: context.clubName,
        managerName: context.managerName,
      },
      source: ARTICLE_SOURCE,
      type: 'INTERVIEW_MANAGER',
    });
  }

  async publishManagerTakeover(
    userId: string,
    previousClubName: string,
    newClubName: string,
  ): Promise<LeagueNewsArticle> {
    const context = await this.repository.findClubContextByOwnerId(userId);
    if (!context) {
      throw new AppError('Aucun club avec division active pour publier la reprise.', 404, 'CLUB_NOT_FOUND');
    }

    const article = buildManagerTakeoverArticle(context, previousClubName, newClubName);
    return this.createAndEmitArticle({
      ...article,
      clubId: context.clubId,
      divisionId: context.divisionId,
      managerName: context.managerName,
      payload: {
        newClubName,
        previousClubName,
      },
      source: ARTICLE_SOURCE,
      type: 'MANAGER_TAKEOVER',
    });
  }

  async publishPlayerHeadline(input: {
    clubId: string;
    clubName: string;
    divisionId: string;
    managerName?: string;
    playerName: string;
    type: Extract<
      LeagueNewsArticleType,
      'PLAYER_MOTM' | 'PLAYER_TOP_ASSIST' | 'PLAYER_TOP_SCORER' | 'RECRUITMENT' | 'TRANSFER_REQUEST'
    >;
  }): Promise<LeagueNewsArticle> {
    const article = buildPlayerHeadline(input);
    return this.createAndEmitArticle({
      ...article,
      clubId: input.clubId,
      divisionId: input.divisionId,
      managerName: input.managerName ?? 'Journal DZ',
      payload: {
        clubName: input.clubName,
        playerName: input.playerName,
      },
      source: ARTICLE_SOURCE,
      type: input.type,
    });
  }

  async publishMatchInterview(input: {
    answers: MatchInterviewArticleAnswer[];
    fixture: MatchInterviewNewsFixture;
    stage: MatchInterviewStage;
  }): Promise<LeagueNewsArticle> {
    const article = buildMatchInterviewArticle(input);

    return this.createAndEmitArticle({
      ...article,
      clubId: input.fixture.managerClubId,
      divisionId: input.fixture.divisionId,
      managerName: input.fixture.managerName,
      payload: {
        awayClubName: input.fixture.awayClubName,
        awayScore: input.fixture.awayScore,
        fixtureId: input.fixture.id,
        homeClubName: input.fixture.homeClubName,
        homeScore: input.fixture.homeScore,
        matchday: input.fixture.matchday,
        stage: input.stage,
      },
      source: ARTICLE_SOURCE,
      type: input.stage === 'PRE_MATCH' ? 'PRE_MATCH_INTERVIEW' : 'POST_MATCH_INTERVIEW',
    });
  }

  async listMyDivisionNews(userId: string): Promise<LeagueNewsArticle[]> {
    const context = await this.repository.findClubContextByOwnerId(userId);
    if (!context) {
      return [];
    }

    return this.repository.listArticlesByDivisionId(context.divisionId);
  }

  private async createAndEmitArticle(
    input: Parameters<NewsRepository['createArticle']>[0],
  ): Promise<LeagueNewsArticle> {
    const article = await this.repository.createArticle(input);
    emitLeagueNewsArticle(article);
    return article;
  }
}

export function buildElHeddafArticle(
  context: NewsClubContext,
  input: ElHeddafInterviewInput,
) {
  const title = `${context.clubName}: ${context.managerName} lance son projet dans ${context.divisionName}`;
  const summary = `${ARTICLE_SOURCE} a recueilli les premiers mots de ${context.managerName} après la création de ${context.clubName}.`;
  const body = [
    `${ARTICLE_SOURCE} a reçu ${context.managerName}, nouveau manager de ${context.clubName}, pour une première interview depuis ${context.city}, ${context.wilaya}.`,
    `Sur l'identité du club, le manager affirme: ${input.identity}`,
    `Concernant les ambitions sportives en ${context.divisionName}, il répond: ${input.ambition}`,
    `Pour le style de jeu attendu au ${context.stadiumName}, sa ligne est claire: ${input.playStyle}`,
    `Aux supporters, ${context.managerName} adresse ce message: ${input.supporters}`,
    `Sa promesse de départ tient en une phrase: ${input.promise}`,
  ].join('\n\n');

  return {
    body,
    summary,
    title,
  };
}

export function buildManagerTakeoverArticle(
  context: NewsClubContext,
  previousClubName: string,
  newClubName: string,
) {
  const title = `${context.managerName} reprend ${previousClubName}, désormais ${newClubName}`;
  const summary = `Nouveau chapitre en ${context.divisionName}: ${previousClubName} change de nom et devient ${newClubName}.`;
  const body = [
    `${ARTICLE_SOURCE} annonce l'arrivée de ${context.managerName} à la tête de ${previousClubName}.`,
    `Le club évoluera désormais sous le nom ${newClubName}, avec une nouvelle identité portée depuis ${context.city}, ${context.wilaya}.`,
    `Cette reprise intervient en ${context.divisionName}, où chaque point comptera dès les prochaines journées.`,
  ].join('\n\n');

  return {
    body,
    summary,
    title,
  };
}

export function buildMatchInterviewArticle(input: {
  answers: MatchInterviewArticleAnswer[];
  fixture: MatchInterviewNewsFixture;
  stage: MatchInterviewStage;
}) {
  const matchup = `${input.fixture.homeClubName} - ${input.fixture.awayClubName}`;
  const isPreMatch = input.stage === 'PRE_MATCH';
  const scoreText =
    input.fixture.homeScore === null || input.fixture.awayScore === null
      ? null
      : `${input.fixture.homeScore}-${input.fixture.awayScore}`;
  const title = isPreMatch
    ? `${input.fixture.managerName} en conférence avant ${matchup}`
    : `${input.fixture.managerName} réagit après ${matchup}${scoreText ? ` (${scoreText})` : ''}`;
  const summary = isPreMatch
    ? `${ARTICLE_SOURCE} publie les mots de ${input.fixture.managerName} avant la journée ${input.fixture.matchday} en ${input.fixture.divisionName}.`
    : `${ARTICLE_SOURCE} recueille la réaction de ${input.fixture.managerName} après la journée ${input.fixture.matchday}.`;
  const intro = isPreMatch
    ? `${input.fixture.managerName}, manager de ${input.fixture.managerClubName}, s'est présenté devant la presse avant ${matchup}.`
    : `${input.fixture.managerName}, manager de ${input.fixture.managerClubName}, a répondu après ${matchup}${scoreText ? ` terminé sur ${scoreText}` : ''}.`;
  const body = [
    intro,
    ...input.answers.map((answer) => `Question: ${answer.question}\nRéponse: ${answer.answer}`),
  ].join('\n\n');

  return {
    body,
    summary,
    title,
  };
}

function buildPlayerHeadline(input: {
  clubName: string;
  playerName: string;
  type: Extract<
    LeagueNewsArticleType,
    'PLAYER_MOTM' | 'PLAYER_TOP_ASSIST' | 'PLAYER_TOP_SCORER' | 'RECRUITMENT' | 'TRANSFER_REQUEST'
  >;
}) {
  if (input.type === 'PLAYER_MOTM') {
    return buildShortArticle(
      `${input.playerName} élu homme du match`,
      `${input.playerName} a porté ${input.clubName} et reçoit la distinction d'homme du match.`,
    );
  }
  if (input.type === 'PLAYER_TOP_SCORER') {
    return buildShortArticle(
      `${input.playerName} prend la tête des buteurs`,
      `${input.playerName} devient le meilleur buteur actuel avec ${input.clubName}.`,
    );
  }
  if (input.type === 'PLAYER_TOP_ASSIST') {
    return buildShortArticle(
      `${input.playerName} prend la tête des passeurs`,
      `${input.playerName} devient le meilleur passeur actuel avec ${input.clubName}.`,
    );
  }
  if (input.type === 'TRANSFER_REQUEST') {
    return buildShortArticle(
      `${input.playerName} demande un transfert`,
      `${input.playerName} a demandé à quitter ${input.clubName}.`,
    );
  }

  return buildShortArticle(
    `${input.clubName} officialise ${input.playerName}`,
    `${input.playerName} rejoint ${input.clubName} pendant la période de recrutement.`,
  );
}

function buildShortArticle(title: string, summary: string) {
  return {
    body: summary,
    summary,
    title,
  };
}

function normalizeInterviewInput(input: ElHeddafInterviewInput): ElHeddafInterviewInput {
  return {
    ambition: input.ambition.trim(),
    identity: input.identity.trim(),
    playStyle: input.playStyle.trim(),
    promise: input.promise.trim(),
    supporters: input.supporters.trim(),
  };
}
