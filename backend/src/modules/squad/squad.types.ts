import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';

export type SquadClubKind = 'HUMAN' | 'BOT';

export type SquadPlayerPosition =
  | 'GK'
  | 'RB'
  | 'CB'
  | 'LB'
  | 'RWB'
  | 'LWB'
  | 'DM'
  | 'CM'
  | 'AM'
  | 'RM'
  | 'LM'
  | 'RW'
  | 'LW'
  | 'ST';

export type SquadPlayerStatus = 'AVAILABLE' | 'INJURED' | 'SUSPENDED' | 'TIRED' | 'RESERVE';

export type SquadPreferredFoot = 'LEFT' | 'RIGHT' | 'BOTH';

export type SquadPlayerPersonality =
  | 'PROFESSIONAL'
  | 'LEADER'
  | 'AMBITIOUS'
  | 'SENSITIVE'
  | 'REBEL'
  | 'STAR'
  | 'PROMISING';

export type PlayerAttributes = {
  agility: number;
  crossing: number;
  decisions: number;
  dribbling: number;
  finishing: number;
  handling: number;
  heading: number;
  leadership: number;
  pace: number;
  passing: number;
  positioning: number;
  reflexes: number;
  setPieces: number;
  stamina: number;
  strength: number;
  tackling: number;
  technique: number;
  vision: number;
  workRate: number;
};

export type SquadContractRecord = {
  expiresAt: Date;
  releaseClauseMinor: number | null;
  salaryMinor: number;
  valueMinor: number;
};

export type ClubPlayerRoles = {
  captainId: string | null;
  clubId: string;
  leftCornerTakerId: string | null;
  longFreeKickTakerId: string | null;
  penaltyTakerId: string | null;
  rightCornerTakerId: string | null;
  shortFreeKickTakerId: string | null;
};

export type UpdatePlayerProfileInput = {
  displayName: string;
  jerseyNumber: number;
};

export type UpdateClubPlayerRolesInput = Partial<Omit<ClubPlayerRoles, 'clubId'>>;

export type ListPlayerForTransferInput = {
  askingPriceMinor?: number | null;
};

export type SquadPlayerRecord = {
  adaptationScore?: number;
  age: number;
  agePeakBand?: string;
  attributes: PlayerAttributes;
  clubId: string;
  clubName: string;
  contract: SquadContractRecord | null;
  displayName: string;
  divisionLevel?: DivisionLevelCode | null;
  fatigue: number;
  form?: number;
  id: string;
  askingPriceMinor?: number | null;
  isTransferListed?: boolean;
  jerseyNumber: number | null;
  matchesPlayedThisDivisionCycle?: number;
  matchesSincePromotion?: number | null;
  morale: number;
  overallBase?: number;
  overallCurrent?: number;
  personality: SquadPlayerPersonality;
  position: SquadPlayerPosition;
  potential: number;
  preferredFoot: SquadPreferredFoot;
  ratingTrendTags?: string[];
  status: SquadPlayerStatus;
  transferListedAt?: Date | null;
};

export type GeneratedSquadPlayer = Omit<SquadPlayerRecord, 'clubId' | 'clubName' | 'id' | 'jerseyNumber'> & {
  contract: SquadContractRecord;
};

export type SquadPlayer = SquadPlayerRecord & {
  overall: number;
};

export type MySquad = {
  players: SquadPlayer[];
  teamOverall: number;
};

export type SquadRepository = {
  ensureSquadsForManager: (userId: string) => Promise<void>;
  applyConditionRecoveryForManager?: (userId: string, now: Date) => Promise<void>;
  findPlayerOwnedByManager: (
    userId: string,
    playerId: string,
  ) => Promise<SquadPlayerRecord | null>;
  findSquadByManager: (userId: string) => Promise<SquadPlayerRecord[]>;
  updatePlayerStatus: (
    playerId: string,
    status: SquadPlayerStatus,
  ) => Promise<SquadPlayerRecord>;
  updatePlayerProfile: (
    player: SquadPlayerRecord,
    input: UpdatePlayerProfileInput,
  ) => Promise<SquadPlayerRecord>;
  updatePlayerTransferListing?: (
    player: SquadPlayerRecord,
    input: Required<ListPlayerForTransferInput> & { listedAt: Date },
  ) => Promise<SquadPlayerRecord>;
  releasePlayerFromClub?: (player: SquadPlayerRecord) => Promise<{ playerId: string }>;
  findRolesByClubId: (clubId: string) => Promise<ClubPlayerRoles | null>;
  upsertRoles: (
    clubId: string,
    input: UpdateClubPlayerRolesInput,
  ) => Promise<ClubPlayerRoles>;
};
