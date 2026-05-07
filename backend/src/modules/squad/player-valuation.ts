import {
  resolveSalaryDivisionTier,
  type DivisionLevelCode,
  type SalaryDivisionTier,
} from '../gameplay/gameplay.constants.js';

const PLAYER_VALUE_TIERS = {
  WILAYA: {
    minValueMinor: 900_000,
    overallMinor: 35_000,
    potentialGapMinor: 55_000,
    youthMinor: 25_000,
  },
  REGIONAL: {
    minValueMinor: 1_600_000,
    overallMinor: 65_000,
    potentialGapMinor: 85_000,
    youthMinor: 40_000,
  },
  DIVISION_3: {
    minValueMinor: 3_500_000,
    overallMinor: 130_000,
    potentialGapMinor: 160_000,
    youthMinor: 75_000,
  },
  DIVISION_2: {
    minValueMinor: 6_500_000,
    overallMinor: 230_000,
    potentialGapMinor: 260_000,
    youthMinor: 120_000,
  },
  DIVISION_1: {
    minValueMinor: 12_000_000,
    overallMinor: 420_000,
    potentialGapMinor: 450_000,
    youthMinor: 200_000,
  },
} as const satisfies Record<SalaryDivisionTier, {
  minValueMinor: number;
  overallMinor: number;
  potentialGapMinor: number;
  youthMinor: number;
}>;

export function calculatePlayerValueMinor(input: {
  age: number;
  divisionLevel?: DivisionLevelCode | null;
  overallCurrent: number;
  potential: number;
}) {
  const tier = PLAYER_VALUE_TIERS[resolveSalaryDivisionTier(input.divisionLevel ?? 'WILAYA')];
  const potentialGap = Math.max(0, input.potential - input.overallCurrent);
  const youthYears = Math.max(0, 32 - input.age);
  const rawValue =
    input.overallCurrent * tier.overallMinor +
    potentialGap * tier.potentialGapMinor +
    youthYears * tier.youthMinor;

  return Math.max(tier.minValueMinor, roundToNearest(rawValue, 10_000));
}

export function normalizePlayerValueMinor(input: {
  age: number;
  currentValueMinor?: number | null;
  divisionLevel?: DivisionLevelCode | null;
  overallCurrent: number;
  potential: number;
}) {
  const estimatedValueMinor = calculatePlayerValueMinor(input);
  if (!input.currentValueMinor || input.currentValueMinor > estimatedValueMinor * 4) {
    return estimatedValueMinor;
  }

  return input.currentValueMinor;
}

export function normalizePlayerReleaseClauseMinor(input: {
  currentReleaseClauseMinor?: number | null;
  valueMinor: number;
}) {
  if (!input.currentReleaseClauseMinor || input.currentReleaseClauseMinor > input.valueMinor * 3) {
    return Math.round(input.valueMinor * 1.7);
  }

  return input.currentReleaseClauseMinor;
}

function roundToNearest(value: number, nearest: number) {
  return Math.round(value / nearest) * nearest;
}
