import type {
  GeneratedSquadPlayer,
  PlayerAttributes,
  SquadClubKind,
  SquadPlayerPersonality,
  SquadPlayerPosition,
  SquadPreferredFoot,
} from './squad.types.js';
import { calculatePlayerValueMinor } from './player-valuation.js';
import { buildPlayerContractExpiryDate } from './player-contract-expiry.js';

type GenerateInitialSquadInput = {
  clubId: string;
  clubKind: SquadClubKind;
  clubName: string;
};

const positionPlan: SquadPlayerPosition[] = [
  'GK',
  'GK',
  'GK',
  'RB',
  'RB',
  'LB',
  'LB',
  'CB',
  'CB',
  'CB',
  'CB',
  'DM',
  'DM',
  'CM',
  'CM',
  'CM',
  'CM',
  'AM',
  'AM',
  'RW',
  'RW',
  'LW',
  'LW',
  'ST',
  'ST',
];

const firstNames = [
  'Karim',
  'Yacine',
  'Islam',
  'Riad',
  'Sofiane',
  'Mehdi',
  'Nadir',
  'Anis',
  'Walid',
  'Farid',
  'Samir',
  'Hichem',
];

const lastNames = [
  'Mansouri',
  'Benkhaled',
  'Amrani',
  'Belkacem',
  'Saidi',
  'Haddad',
  'Zerrouki',
  'Hamidi',
  'Touati',
  'Ferhat',
  'Bouali',
  'Kaci',
];

const personalities: SquadPlayerPersonality[] = [
  'PROFESSIONAL',
  'LEADER',
  'AMBITIOUS',
  'SENSITIVE',
  'REBEL',
  'STAR',
  'PROMISING',
];

const feet: SquadPreferredFoot[] = ['RIGHT', 'LEFT', 'BOTH'];

export function generateInitialSquad(input: GenerateInitialSquadInput): GeneratedSquadPlayer[] {
  return positionPlan.map((position, index) => {
    const seed = `${input.clubId}:${input.clubKind}:${position}:${index}`;
    const attributes = buildAttributes(seed, position, input.clubKind);
    const averageAttribute = average(Object.values(attributes));
    const age = numberFromSeed(`${seed}:age`, 18, position === 'GK' ? 35 : 33);
    const rawPotential = numberFromSeed(`${seed}:potential`, 48, 80);
    const potential = Math.max(Math.round(averageAttribute), rawPotential);
    const valueMinor = calculatePlayerValueMinor({
      age,
      divisionLevel: 'WILAYA',
      overallCurrent: averageAttribute,
      potential: Math.max(averageAttribute, potential),
    });
    const salaryMinor = Math.round((averageAttribute * 13_500 + input.clubName.length * 700) / 100) * 100;
    const releaseClauseMinor =
      input.clubKind === 'HUMAN' ? Math.round(valueMinor * 1.85) : Math.round(valueMinor * 1.55);

    return {
      age,
      attributes,
      contract: {
        expiresAt: buildPlayerContractExpiryDate(seed, age, input.clubKind),
        releaseClauseMinor,
        salaryMinor,
        valueMinor,
      },
      displayName: buildDisplayName(seed),
      fatigue: numberFromSeed(`${seed}:fatigue`, 5, 25),
      morale: numberFromSeed(`${seed}:morale`, 50, 85),
      personality: personalities[numberFromSeed(`${seed}:personality`, 0, personalities.length - 1)]!,
      position,
      potential,
      preferredFoot: feet[numberFromSeed(`${seed}:foot`, 0, feet.length - 1)]!,
      status: 'AVAILABLE',
    };
  });
}

function buildAttributes(
  seed: string,
  position: SquadPlayerPosition,
  clubKind: SquadClubKind,
): PlayerAttributes {
  const baseMin = clubKind === 'HUMAN' ? 36 : 34;
  const baseMax = clubKind === 'HUMAN' ? 50 : 48;
  const attributes: PlayerAttributes = {
    agility: numberFromSeed(`${seed}:agility`, baseMin, baseMax),
    crossing: numberFromSeed(`${seed}:crossing`, baseMin, baseMax),
    decisions: numberFromSeed(`${seed}:decisions`, baseMin, baseMax),
    dribbling: numberFromSeed(`${seed}:dribbling`, baseMin, baseMax),
    finishing: numberFromSeed(`${seed}:finishing`, baseMin, baseMax),
    handling: numberFromSeed(`${seed}:handling`, 20, 36),
    heading: numberFromSeed(`${seed}:heading`, baseMin, baseMax),
    leadership: numberFromSeed(`${seed}:leadership`, baseMin, baseMax),
    pace: numberFromSeed(`${seed}:pace`, baseMin, baseMax),
    passing: numberFromSeed(`${seed}:passing`, baseMin, baseMax),
    positioning: numberFromSeed(`${seed}:positioning`, baseMin, baseMax),
    reflexes: numberFromSeed(`${seed}:reflexes`, 20, 36),
    setPieces: numberFromSeed(`${seed}:setPieces`, baseMin, baseMax),
    stamina: numberFromSeed(`${seed}:stamina`, baseMin, baseMax),
    strength: numberFromSeed(`${seed}:strength`, baseMin, baseMax),
    tackling: numberFromSeed(`${seed}:tackling`, baseMin, baseMax),
    technique: numberFromSeed(`${seed}:technique`, baseMin, baseMax),
    vision: numberFromSeed(`${seed}:vision`, baseMin, baseMax),
    workRate: numberFromSeed(`${seed}:workRate`, baseMin, baseMax),
  };

  boostPositionAttributes(attributes, seed, position);
  return attributes;
}

function boostPositionAttributes(
  attributes: PlayerAttributes,
  seed: string,
  position: SquadPlayerPosition,
) {
  const boost = (key: keyof PlayerAttributes, min = 5, max = 12) => {
    attributes[key] = clamp(attributes[key] + numberFromSeed(`${seed}:boost:${key}`, min, max), 20, 90);
  };

  if (position === 'GK') {
    boost('reflexes', 18, 28);
    boost('handling', 17, 26);
    boost('positioning', 8, 16);
    return;
  }

  const boostMap: Record<SquadPlayerPosition, Array<keyof PlayerAttributes>> = {
    AM: ['passing', 'technique', 'vision', 'dribbling'],
    CB: ['tackling', 'heading', 'strength', 'positioning'],
    CM: ['passing', 'technique', 'vision', 'stamina'],
    DM: ['tackling', 'positioning', 'workRate', 'stamina'],
    GK: [],
    LB: ['pace', 'stamina', 'tackling', 'crossing'],
    LM: ['pace', 'dribbling', 'crossing', 'technique'],
    LW: ['pace', 'dribbling', 'crossing', 'finishing'],
    RB: ['pace', 'stamina', 'tackling', 'crossing'],
    RM: ['pace', 'dribbling', 'crossing', 'technique'],
    RW: ['pace', 'dribbling', 'crossing', 'finishing'],
    RWB: ['pace', 'stamina', 'crossing', 'workRate'],
    LWB: ['pace', 'stamina', 'crossing', 'workRate'],
    ST: ['finishing', 'heading', 'strength', 'positioning'],
  };

  for (const key of boostMap[position]) {
    boost(key);
  }
}

function buildDisplayName(seed: string) {
  const firstName = firstNames[numberFromSeed(`${seed}:first`, 0, firstNames.length - 1)]!;
  const lastName = lastNames[numberFromSeed(`${seed}:last`, 0, lastNames.length - 1)]!;
  return `${firstName} ${lastName}`;
}

function numberFromSeed(seed: string, min: number, max: number) {
  const range = max - min + 1;
  return min + (hashString(seed) % range);
}

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
