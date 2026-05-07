import type { LeagueNewsArticle } from '../news/news.types.js';

export type MatchInterviewStage = 'POST_MATCH' | 'PRE_MATCH';

export type MatchInterviewTopic =
  | 'IMPORTANCE'
  | 'OPPONENT'
  | 'OPPONENT_PLAYER'
  | 'OWN_PLAYER'
  | 'OWN_TEAM'
  | 'RESULT'
  | 'TACTICS';

export type MatchInterviewQuestion = {
  id: string;
  prompt: string;
  stage: MatchInterviewStage;
  topic: MatchInterviewTopic;
};

export type MatchInterviewAnswerInput = {
  answer: string;
  questionId: string;
};

export type MatchInterviewSubmitInput = {
  answers: MatchInterviewAnswerInput[];
  fixtureId: string;
  stage: MatchInterviewStage;
};

export type MatchInterviewArticleAnswer = {
  answer: string;
  question: string;
  questionId: string;
};

export type MatchImportance = {
  label: string;
  level: 'HIGH' | 'LOW' | 'NORMAL';
  reasons: string[];
};

export type MatchInterviewFixtureContext = {
  awayClubId: string;
  awayClubName: string;
  awayCrestUrl?: string | null;
  awayManagerName: string | null;
  awayScore: number | null;
  awayTeamOverall: number;
  divisionId: string;
  divisionName: string;
  hasFinishedMatch: boolean;
  homeClubId: string;
  homeClubName: string;
  homeCrestUrl?: string | null;
  homeManagerName: string | null;
  homeScore: number | null;
  homeTeamOverall: number;
  id: string;
  managerClubId: string;
  managerClubName: string;
  managerIsHome: boolean;
  managerName: string;
  managerStandingPosition: number | null;
  matchday: number;
  opponentClubId: string;
  opponentClubName: string;
  opponentPlayers: MatchInterviewPlayer[];
  opponentStandingPosition: number | null;
  ownPlayers: MatchInterviewPlayer[];
  playedAt: Date | null;
  scheduledAt: Date | null;
  seasonId: string;
  stats: MatchInterviewStats | null;
  status: 'PLAYED' | 'POSTPONED' | 'SCHEDULED';
};

export type MatchInterviewPlayer = {
  id: string;
  name: string;
  overall: number;
  position: string;
};

export type MatchInterviewStats = {
  away: MatchInterviewTeamStats;
  home: MatchInterviewTeamStats;
};

export type MatchInterviewTeamStats = {
  fouls: number;
  injuries: number;
  possession: number;
  redCards: number;
  shots: number;
  shotsOnTarget: number;
  xG: number;
  yellowCards: number;
};

export type PublicMatchPressConference = {
  canSubmit: boolean;
  closesAt: string | null;
  fixture: {
    awayClubName: string;
    awayCrestUrl?: string | null;
    awayScore: number | null;
    divisionName: string;
    homeClubName: string;
    homeCrestUrl?: string | null;
    homeScore: number | null;
    id: string;
    managerClubName: string;
    managerIsHome: boolean;
    matchday: number;
    opponentClubName: string;
    playedAt: string | null;
    scheduledAt: string | null;
    status: MatchInterviewFixtureContext['status'];
  };
  importance: MatchImportance;
  questions: MatchInterviewQuestion[];
  stage: MatchInterviewStage;
  submitted: boolean;
};

export type MatchInterviewRepository = {
  applyPreMatchMoraleBoost: (input: {
    clubId: string;
    featuredPlayerDelta: number;
    featuredPlayerIds: string[];
    teamDelta: number;
  }) => Promise<void>;
  findFixtureForManager: (userId: string, fixtureId: string) => Promise<MatchInterviewFixtureContext | null>;
  findNextFixtureForManager: (userId: string) => Promise<MatchInterviewFixtureContext | null>;
  findPendingPostMatchFixtureForManager: (userId: string) => Promise<MatchInterviewFixtureContext | null>;
  hasSubmittedInterview: (
    clubId: string,
    fixtureId: string,
    stage: MatchInterviewStage,
  ) => Promise<boolean>;
};

export type MatchInterviewNewsPublisher = {
  publishMatchInterview(input: {
    answers: MatchInterviewArticleAnswer[];
    fixture: MatchInterviewFixtureContext;
    stage: MatchInterviewStage;
  }): Promise<LeagueNewsArticle>;
};
