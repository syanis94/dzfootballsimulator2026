export type ElHeddafInterviewInput = {
  ambition: string;
  identity: string;
  playStyle: string;
  promise: string;
  supporters: string;
};

export type LeagueNewsArticleType =
  | 'INTERVIEW_MANAGER'
  | 'MANAGER_TAKEOVER'
  | 'POST_MATCH_INTERVIEW'
  | 'PRE_MATCH_INTERVIEW'
  | 'PLAYER_MOTM'
  | 'PLAYER_TOP_ASSIST'
  | 'PLAYER_TOP_SCORER'
  | 'RECRUITMENT'
  | 'TRANSFER_REQUEST';

export type LeagueNewsArticle = {
  body: string;
  clubId: string | null;
  createdAt: Date;
  divisionId: string;
  id: string;
  managerName: string;
  payload: Record<string, unknown> | null;
  source: string;
  summary: string;
  title: string;
  type: LeagueNewsArticleType;
};

export type NewsClubContext = {
  city: string;
  clubId: string;
  clubName: string;
  divisionId: string;
  divisionName: string;
  managerName: string;
  stadiumName: string;
  wilaya: string;
};

export type CreateLeagueNewsArticleInput = {
  body: string;
  clubId: string;
  divisionId: string;
  managerName: string;
  payload?: Record<string, unknown> | null;
  source: string;
  summary: string;
  title: string;
  type: LeagueNewsArticleType;
};

export type NewsRepository = {
  createArticle: (input: CreateLeagueNewsArticleInput) => Promise<LeagueNewsArticle>;
  findClubContextByOwnerId: (userId: string) => Promise<NewsClubContext | null>;
  listArticlesByDivisionId: (divisionId: string) => Promise<LeagueNewsArticle[]>;
};
