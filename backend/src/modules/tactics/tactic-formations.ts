import type {
  TacticFormation,
  TacticPlayerPosition,
  TacticSlotRecord,
} from './tactics.types.js';

export type FormationSlotDefinition = Omit<TacticSlotRecord, 'player' | 'playerId'>;

export const formationLabels: Record<TacticFormation, string> = {
  FIVE_THREE_TWO: '5-3-2',
  FOUR_FOUR_TWO: '4-4-2',
  FOUR_THREE_THREE: '4-3-3',
  FOUR_TWO_THREE_ONE: '4-2-3-1',
  THREE_FIVE_TWO: '3-5-2',
};

export const supportedFormations = Object.keys(formationLabels) as TacticFormation[];

export const formationSlots: Record<TacticFormation, FormationSlotDefinition[]> = {
  FOUR_THREE_THREE: [
    slot('GK', 'GK', 50, 91, 1),
    slot('LB', 'LB', 16, 75, 2),
    slot('LCB', 'CB', 37, 75, 3),
    slot('RCB', 'CB', 63, 75, 4),
    slot('RB', 'RB', 84, 75, 5),
    slot('DM', 'DM', 50, 56, 6),
    slot('LCM', 'CM', 30, 48, 7),
    slot('RCM', 'CM', 70, 48, 8),
    slot('LW', 'LW', 25, 24, 9),
    slot('ST', 'ST', 50, 18, 10),
    slot('RW', 'RW', 75, 24, 11),
  ],
  FOUR_FOUR_TWO: [
    slot('GK', 'GK', 50, 91, 1),
    slot('LB', 'LB', 16, 75, 2),
    slot('LCB', 'CB', 38, 75, 3),
    slot('RCB', 'CB', 62, 75, 4),
    slot('RB', 'RB', 84, 75, 5),
    slot('LM', 'LM', 22, 48, 6),
    slot('LCM', 'CM', 42, 52, 7),
    slot('RCM', 'CM', 58, 52, 8),
    slot('RM', 'RM', 78, 48, 9),
    slot('LST', 'ST', 42, 22, 10),
    slot('RST', 'ST', 58, 22, 11),
  ],
  FOUR_TWO_THREE_ONE: [
    slot('GK', 'GK', 50, 91, 1),
    slot('LB', 'LB', 16, 75, 2),
    slot('LCB', 'CB', 38, 75, 3),
    slot('RCB', 'CB', 62, 75, 4),
    slot('RB', 'RB', 84, 75, 5),
    slot('LDM', 'DM', 40, 58, 6),
    slot('RDM', 'DM', 60, 58, 7),
    slot('LW', 'LW', 25, 36, 8),
    slot('AM', 'AM', 50, 34, 9),
    slot('RW', 'RW', 75, 36, 10),
    slot('ST', 'ST', 50, 18, 11),
  ],
  THREE_FIVE_TWO: [
    slot('GK', 'GK', 50, 91, 1),
    slot('LCB', 'CB', 30, 75, 2),
    slot('CB', 'CB', 50, 77, 3),
    slot('RCB', 'CB', 70, 75, 4),
    slot('LWB', 'LWB', 16, 52, 5),
    slot('LCM', 'CM', 38, 51, 6),
    slot('DM', 'DM', 50, 58, 7),
    slot('RCM', 'CM', 62, 51, 8),
    slot('RWB', 'RWB', 84, 52, 9),
    slot('LST', 'ST', 42, 22, 10),
    slot('RST', 'ST', 58, 22, 11),
  ],
  FIVE_THREE_TWO: [
    slot('GK', 'GK', 50, 91, 1),
    slot('LWB', 'LWB', 13, 73, 2),
    slot('LCB', 'CB', 32, 77, 3),
    slot('CB', 'CB', 50, 79, 4),
    slot('RCB', 'CB', 68, 77, 5),
    slot('RWB', 'RWB', 87, 73, 6),
    slot('LCM', 'CM', 35, 51, 7),
    slot('CM', 'CM', 50, 55, 8),
    slot('RCM', 'CM', 65, 51, 9),
    slot('LST', 'ST', 42, 22, 10),
    slot('RST', 'ST', 58, 22, 11),
  ],
};

function slot(
  slotKey: string,
  position: TacticPlayerPosition,
  x: number,
  y: number,
  sortOrder: number,
): FormationSlotDefinition {
  return { position, slotKey, sortOrder, x, y };
}
