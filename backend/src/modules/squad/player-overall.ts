import type { PlayerAttributes, SquadPlayerPosition } from './squad.types.js';

type AttributeWeight = {
  key: keyof PlayerAttributes;
  weight: number;
};

const defaultWeights: AttributeWeight[] = [
  { key: 'technique', weight: 0.16 },
  { key: 'decisions', weight: 0.14 },
  { key: 'stamina', weight: 0.12 },
  { key: 'passing', weight: 0.12 },
  { key: 'pace', weight: 0.1 },
  { key: 'workRate', weight: 0.1 },
  { key: 'strength', weight: 0.08 },
  { key: 'vision', weight: 0.08 },
  { key: 'tackling', weight: 0.06 },
  { key: 'finishing', weight: 0.04 },
];

const positionWeights: Partial<Record<SquadPlayerPosition, AttributeWeight[]>> = {
  AM: [
    { key: 'technique', weight: 0.18 },
    { key: 'vision', weight: 0.18 },
    { key: 'passing', weight: 0.16 },
    { key: 'dribbling', weight: 0.14 },
    { key: 'decisions', weight: 0.12 },
    { key: 'finishing', weight: 0.1 },
    { key: 'pace', weight: 0.07 },
    { key: 'stamina', weight: 0.05 },
  ],
  CB: [
    { key: 'tackling', weight: 0.24 },
    { key: 'heading', weight: 0.18 },
    { key: 'strength', weight: 0.16 },
    { key: 'positioning', weight: 0.14 },
    { key: 'decisions', weight: 0.1 },
    { key: 'pace', weight: 0.08 },
    { key: 'leadership', weight: 0.05 },
    { key: 'passing', weight: 0.05 },
  ],
  CM: [
    { key: 'passing', weight: 0.15 },
    { key: 'technique', weight: 0.15 },
    { key: 'vision', weight: 0.12 },
    { key: 'decisions', weight: 0.12 },
    { key: 'stamina', weight: 0.1 },
    { key: 'workRate', weight: 0.1 },
    { key: 'tackling', weight: 0.08 },
    { key: 'pace', weight: 0.06 },
    { key: 'strength', weight: 0.04 },
    { key: 'finishing', weight: 0.04 },
    { key: 'agility', weight: 0.04 },
  ],
  DM: [
    { key: 'tackling', weight: 0.18 },
    { key: 'positioning', weight: 0.16 },
    { key: 'workRate', weight: 0.14 },
    { key: 'stamina', weight: 0.12 },
    { key: 'passing', weight: 0.12 },
    { key: 'decisions', weight: 0.12 },
    { key: 'strength', weight: 0.08 },
    { key: 'technique', weight: 0.08 },
  ],
  GK: [
    { key: 'reflexes', weight: 0.4 },
    { key: 'handling', weight: 0.25 },
    { key: 'positioning', weight: 0.2 },
    { key: 'agility', weight: 0.05 },
    { key: 'decisions', weight: 0.05 },
    { key: 'passing', weight: 0.05 },
  ],
  LB: fullBackWeights(),
  LWB: fullBackWeights(),
  RB: fullBackWeights(),
  RWB: fullBackWeights(),
  LM: wingerWeights(),
  LW: wingerWeights(),
  RM: wingerWeights(),
  RW: wingerWeights(),
  ST: [
    { key: 'finishing', weight: 0.3 },
    { key: 'technique', weight: 0.15 },
    { key: 'pace', weight: 0.15 },
    { key: 'dribbling', weight: 0.1 },
    { key: 'heading', weight: 0.1 },
    { key: 'strength', weight: 0.1 },
    { key: 'decisions', weight: 0.05 },
    { key: 'positioning', weight: 0.05 },
  ],
};

export function calculatePlayerOverall(
  position: SquadPlayerPosition,
  attributes: PlayerAttributes,
): number {
  const weights = positionWeights[position] ?? defaultWeights;
  const score = weights.reduce((total, weight) => {
    return total + attributes[weight.key] * weight.weight;
  }, 0);

  return clamp(Math.floor(score + Number.EPSILON * 100), 1, 99);
}

export function resolveVisiblePlayerOverall(input: {
  attributes: PlayerAttributes;
  overallCurrent?: number | null;
  position: SquadPlayerPosition;
}): number {
  if (typeof input.overallCurrent === 'number' && Number.isFinite(input.overallCurrent)) {
    return clamp(Math.round(input.overallCurrent), 0, 100);
  }

  return calculatePlayerOverall(input.position, input.attributes);
}

function fullBackWeights(): AttributeWeight[] {
  return [
    { key: 'pace', weight: 0.18 },
    { key: 'stamina', weight: 0.16 },
    { key: 'tackling', weight: 0.16 },
    { key: 'crossing', weight: 0.14 },
    { key: 'workRate', weight: 0.12 },
    { key: 'positioning', weight: 0.1 },
    { key: 'technique', weight: 0.08 },
    { key: 'passing', weight: 0.06 },
  ];
}

function wingerWeights(): AttributeWeight[] {
  return [
    { key: 'pace', weight: 0.2 },
    { key: 'dribbling', weight: 0.18 },
    { key: 'crossing', weight: 0.14 },
    { key: 'technique', weight: 0.14 },
    { key: 'finishing', weight: 0.1 },
    { key: 'passing', weight: 0.1 },
    { key: 'agility', weight: 0.08 },
    { key: 'stamina', weight: 0.06 },
  ];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
