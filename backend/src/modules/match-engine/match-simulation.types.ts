import type { MatchEngineEvent, MatchEngineResult, MatchEngineTeam } from './match-engine.types.js';

export type SimulatableFixture = {
  away: MatchEngineTeam;
  awayClubId: string;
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
  saveSimulation: (simulation: StoredMatchSimulation) => Promise<PublicMatchSimulationResult>;
};
