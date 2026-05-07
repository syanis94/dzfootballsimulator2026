import type { MatchEngineEvent, MatchEngineResult, MatchEngineTeam } from './match-engine.types.js';

export type SimulatableFixture = {
  away: MatchEngineTeam;
  awayClubId: string;
  competitionType: 'ALGERIA_CUP' | 'CHAMPIONSHIP' | 'FRIENDLY' | 'REGIONAL_CUP' | 'SECTOR_CUP' | 'WILAYA_CUP';
  cupRound: number | null;
  cupRoundName: string | null;
  cupTieNumber: number | null;
  cupWinnerClubId: string | null;
  divisionId: string;
  hasFinishedMatch: boolean;
  home: MatchEngineTeam;
  homeClubId: string;
  id: string;
  managerClubId: string;
  matchday: number;
  scheduledAt: Date | null;
  seasonId: string;
  status: 'PLAYED' | 'POSTPONED' | 'SCHEDULED';
};

export type StandingDelta = {
  drawn: number;
  goalDifference: number;
  goalsAgainst: number;
  goalsFor: number;
  lost: number;
  played: number;
  points: number;
  won: number;
};

export type PublicMatchSimulationResult = MatchEngineResult & {
  divisionId: string;
  fixtureId: string;
  matchId?: string;
  matchday: number;
};

export type StoredMatchSimulation = {
  engineResult: MatchEngineResult;
  events: MatchEngineEvent[];
  fixture: SimulatableFixture;
  match: {
    awayScore: number;
    homeScore: number;
    playedAt: Date;
    seed: string;
    status: 'FINISHED';
  };
  publicResult: PublicMatchSimulationResult;
  standingDeltas: {
    away: StandingDelta;
    home: StandingDelta;
  };
};

export type MatchSimulationRepository = {
  findNextFixtureForManager: (userId: string) => Promise<SimulatableFixture | null>;
  hasSubmittedMatchInterview: (
    clubId: string,
    fixtureId: string,
    stage: 'PRE_MATCH',
  ) => Promise<boolean>;
  saveSimulation: (simulation: StoredMatchSimulation) => Promise<PublicMatchSimulationResult>;
};
