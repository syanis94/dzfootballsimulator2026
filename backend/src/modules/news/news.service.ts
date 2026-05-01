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
