import type { PlayerAttributes } from '../squad/squad.types.js';

export type TacticFormation =
  | 'FOUR_FOUR_TWO'
  | 'FOUR_THREE_THREE'
  | 'FOUR_TWO_THREE_ONE'
  | 'THREE_FIVE_TWO'
  | 'FIVE_THREE_TWO';

export type TacticalMentality = 'DEFENSIVE' | 'BALANCED' | 'ATTACKING';
export type TacticalPressing = 'LOW' | 'MEDIUM' | 'HIGH';
export type TacticalTempo = 'SLOW' | 'NORMAL' | 'FAST';
export type TacticalWidth = 'NARROW' | 'BALANCED' | 'WIDE';
export type DefensiveLine = 'LOW' | 'MEDIUM' | 'HIGH';
export type PassingStyle = 'SHORT' | 'MIXED' | 'DIRECT';
export type MarkingInstruction = 'ZONAL' | 'NORMAL' | 'TIGHT';
export type PlayerPressingInstruction = 'CONSERVE' | 'NORMAL' | 'INTENSE';
export type RunsInstruction = 'NO' | 'BALANCED' | 'YES';
export type PassingRiskInstruction = 'SAFE' | 'BALANCED' | 'RISKY';
export type ShootingInstruction = 'RARE' | 'NORMAL' | 'FREQUENT';
export type SupportInstruction = 'DEFEND' | 'BALANCED' | 'ATTACK';

export type TacticPlayerPosition =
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

export type TacticClubPlayer = {
  age?: number;
  attributes?: PlayerAttributes;
  displayName: string;
  fatigue?: number;
  id: string;
  jerseyNumber?: number | null;
  morale?: number;
  overall?: number;
  personality?: string;
  position: TacticPlayerPosition;
  potential?: number;
  preferredFoot?: string;
  status?: string;
};

export type TacticClub = {
  id: string;
  name: string;
  players: TacticClubPlayer[];
  teamOverall: number;
};

export type TacticSlotInput = {
  playerId?: string | null;
  slotKey: string;
};

export type TacticInstructionInput = {
  marking: MarkingInstruction;
  passes: PassingRiskInstruction;
  playerId: string;
  pressing: PlayerPressingInstruction;
  runs: RunsInstruction;
  shooting: ShootingInstruction;
  support: SupportInstruction;
};

export type SaveTacticInput = {
  defensiveLine: DefensiveLine;
  formation: TacticFormation;
  instructions: TacticInstructionInput[];
  mentality: TacticalMentality;
  passingStyle: PassingStyle;
  pressing: TacticalPressing;
  slots: TacticSlotInput[];
  tempo: TacticalTempo;
  width: TacticalWidth;
};

export type TacticSlotRecord = {
  player: TacticClubPlayer | null;
  playerId: string | null;
  position: TacticPlayerPosition;
  slotKey: string;
  sortOrder: number;
  x: number;
  y: number;
};

export type TacticInstructionRecord = TacticInstructionInput;

export type TacticRecord = Omit<SaveTacticInput, 'instructions' | 'slots'> & {
  club: TacticClub;
  id: string;
  instructions: TacticInstructionRecord[];
  slots: TacticSlotRecord[];
};

export type PublicTactic = {
  club: TacticClub;
  collective: {
    defensiveLine: DefensiveLine;
    mentality: TacticalMentality;
    passingStyle: PassingStyle;
    pressing: TacticalPressing;
    tempo: TacticalTempo;
    width: TacticalWidth;
  };
  formation: TacticFormation;
  id: string;
  instructions: TacticInstructionRecord[];
  slots: TacticSlotRecord[];
};

export type TacticsRepository = {
  findClubForManager: (userId: string) => Promise<TacticClub | null>;
  findTacticByClubId: (clubId: string) => Promise<TacticRecord | null>;
  saveTactic: (clubId: string, input: SaveTacticInput) => Promise<TacticRecord>;
};
