export type GeneratedFixture = {
  awayClubId: string | null;
  homeClubId: string | null;
  matchday: number;
};

export type CompetitionClub = {
  id: string;
  kind: 'HUMAN' | 'BOT';
  name: string;
};

export type MySeasonLineupPlayer = {
  displayName: string;
  id: string;
  jerseyNumber: number | null;
  overall: number;
  position: string;
};

export type MySeasonTeamStats = {
  fouls: number;
  injuries: number;
  possession: number;
  redCards: number;
  shots: number;
  shotsOnTarget: number;
  xG: number;
  yellowCards: number;
};

export type MySeasonScheduledMatch = {
  awayClubId: string;
  awayClubName: string;
  awayCrestUrl?: string | null;
  awayKitUrl?: string | null;
  awayManagerName: string | null;
  awayScore: number | null;
  awayStarters: MySeasonLineupPlayer[];
  awayTeamOverall: number;
  competitionType: 'ALGERIA_CUP' | 'CHAMPIONSHIP' | 'FRIENDLY' | 'REGIONAL_CUP' | 'SECTOR_CUP' | 'WILAYA_CUP';
  cupRound: number | null;
  cupRoundName: string | null;
  homeClubId: string;
  homeClubName: string;
  homeCrestUrl?: string | null;
  homeKitUrl?: string | null;
  homeManagerName: string | null;
  homeScore: number | null;
  homeStarters: MySeasonLineupPlayer[];
  homeTeamOverall: number;
  id: string;
  isCurrentUserMatch: boolean;
  matchday: number;
  playedAt: string | null;
  scheduledAt: string | null;
  stats: {
    away: MySeasonTeamStats;
    home: MySeasonTeamStats;
  } | null;
  status: 'PLAYED' | 'SCHEDULED';
  substitutions: Array<{
    clubId: string | null;
    minute: number;
    playerInName: string;
    playerOutName: string;
  }>;
  summaryEvents: Array<{
    clubId: string | null;
    description: string;
    minute: number;
    type: string;
  }>;
};

export type MySeason = {
  currentMatchday: number;
  division: {
    clubCount: number;
    code: string;
    id: string;
    level: 'D1' | 'D2' | 'NATIONAL1' | 'NATIONAL2' | 'NATIONAL3' | 'REGIONAL' | 'SECTOR' | 'WILAYA';
    name: string;
    regionName: string | null;
    sector: 'EST' | 'NORD' | 'OUEST' | 'SUD' | null;
    wilayaName: string | null;
  };
  nextMatch: MySeasonScheduledMatch | null;
  recentForm: Array<'D' | 'N' | 'V'>;
  scheduledMatches: MySeasonScheduledMatch[];
  season: {
    code: string;
    id: string;
    name: string;
  };
  standings: Array<{
    clubId: string;
    clubName: string;
    crestUrl?: string | null;
    drawn: number;
    goalDifference: number;
    goalsAgainst: number;
    goalsFor: number;
    lost: number;
    played: number;
    points: number;
    position: number;
    isCurrentUserClub: boolean;
    isPromotionZone: boolean;
    isRelegationZone: boolean;
    won: number;
  }>;
};

export type CompetitionRepository = {
  ensureMySeason: (userId: string) => Promise<MySeason | null>;
};
