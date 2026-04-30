export type GeneratedFixture = {
  awayClubId: string;
  homeClubId: string;
  matchday: number;
};

export type CompetitionClub = {
  id: string;
  kind: 'HUMAN' | 'BOT';
  name: string;
};

export type MySeason = {
  currentMatchday: number;
  division: {
    clubCount: number;
    code: string;
    id: string;
    level: 'D1' | 'D2' | 'REGIONAL';
    name: string;
  };
  nextMatch: {
    awayClubName: string;
    homeClubName: string;
    id: string;
    matchday: number;
  } | null;
  scheduledMatches: Array<{
    awayClubName: string;
    homeClubName: string;
    id: string;
    matchday: number;
  }>;
  season: {
    code: string;
    id: string;
    name: string;
  };
  standings: Array<{
    clubId: string;
    clubName: string;
    drawn: number;
    goalDifference: number;
    goalsAgainst: number;
    goalsFor: number;
    lost: number;
    played: number;
    points: number;
    position: number;
    won: number;
  }>;
};

export type CompetitionRepository = {
  ensureMySeason: (userId: string) => Promise<MySeason | null>;
};
