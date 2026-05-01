export type MatchEngineTactic = {
  mentality: 'ATTACKING' | 'BALANCED' | 'DEFENSIVE';
  pressing: 'HIGH' | 'LOW' | 'MEDIUM';
  tempo: 'FAST' | 'NORMAL' | 'SLOW';
};

export type MatchEnginePlayer = {
  fatigue: number;
  id: string;
  morale: number;
  name: string;
  overall: number;
  position: string;
};

export type MatchEngineTeam = {
  id: string;
  name: string;
  players: MatchEnginePlayer[];
  tactic: MatchEngineTactic;
};

export type MatchEngineInput = {
  away: MatchEngineTeam;
  home: MatchEngineTeam;
  homeAdvantage: number;
  seed: string;
};

export type MatchTeamStats = {
  fouls: number;
  injuries: number;
  possession: number;
  redCards: number;
  shots: number;
  shotsOnTarget: number;
  xG: number;
  yellowCards: number;
};

export type MatchEngineEventType = 'GOAL' | 'INJURY' | 'RED_CARD' | 'SHOT' | 'YELLOW_CARD';

export type MatchEngineEvent = {
  clubId: string;
  description: string;
  metadata?: Record<string, number | string>;
  minute: number;
  playerId?: string;
  relatedPlayerId?: string;
  type: MatchEngineEventType;
};

export type MatchPlayerRating = {
  clubId: string;
  playerId: string;
  rating: number;
};

export type MatchEngineResult = {
  events: MatchEngineEvent[];
  playerRatings: MatchPlayerRating[];
  score: {
    away: number;
    home: number;
  };
  stats: {
    away: MatchTeamStats;
    home: MatchTeamStats;
  };
};
