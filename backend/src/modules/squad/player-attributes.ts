import type { PlayerAttributes } from './squad.types.js';

export const PLAYER_ATTRIBUTE_KEYS = [
  'agility',
  'crossing',
  'decisions',
  'dribbling',
  'finishing',
  'handling',
  'heading',
  'leadership',
  'pace',
  'passing',
  'positioning',
  'reflexes',
  'setPieces',
  'stamina',
  'strength',
  'tackling',
  'technique',
  'vision',
  'workRate',
] as const satisfies readonly (keyof PlayerAttributes)[];

export type PlayerAttributeKey = (typeof PLAYER_ATTRIBUTE_KEYS)[number];

export const PLAYER_ATTRIBUTE_LABELS: Record<PlayerAttributeKey, string> = {
  agility: 'Agilite',
  crossing: 'Centres',
  decisions: 'Decisions',
  dribbling: 'Dribbles',
  finishing: 'Finition',
  handling: 'Prise de balle',
  heading: 'Jeu de tete',
  leadership: 'Leadership',
  pace: 'Vitesse',
  passing: 'Passes',
  positioning: 'Placement',
  reflexes: 'Reflexes',
  setPieces: 'Coups de pied arretes',
  stamina: 'Endurance',
  strength: 'Force',
  tackling: 'Tacles',
  technique: 'Technique',
  vision: 'Vision',
  workRate: 'Activite',
};

export const PLAYER_ATTRIBUTE_GROUPS = [
  {
    key: 'technique',
    label: 'Technique',
    keys: ['technique', 'dribbling', 'passing', 'crossing', 'finishing', 'setPieces'],
  },
  {
    key: 'physical',
    label: 'Physique',
    keys: ['pace', 'stamina', 'strength', 'agility', 'heading'],
  },
  {
    key: 'mental',
    label: 'Mental',
    keys: ['vision', 'decisions', 'workRate', 'leadership', 'positioning'],
  },
  {
    key: 'defensiveGoalkeeper',
    label: 'Gardien / Defense',
    keys: ['reflexes', 'handling', 'tackling'],
  },
] as const satisfies readonly {
  key: string;
  label: string;
  keys: readonly PlayerAttributeKey[];
}[];

type RawPlayerAttributes = Record<PlayerAttributeKey, number>;

export function mapPlayerAttributes<T extends RawPlayerAttributes>(player: T): PlayerAttributes {
  return {
    agility: player.agility,
    crossing: player.crossing,
    decisions: player.decisions,
    dribbling: player.dribbling,
    finishing: player.finishing,
    handling: player.handling,
    heading: player.heading,
    leadership: player.leadership,
    pace: player.pace,
    passing: player.passing,
    positioning: player.positioning,
    reflexes: player.reflexes,
    setPieces: player.setPieces,
    stamina: player.stamina,
    strength: player.strength,
    tackling: player.tackling,
    technique: player.technique,
    vision: player.vision,
    workRate: player.workRate,
  };
}
