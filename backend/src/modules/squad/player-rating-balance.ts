import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';

type RatingBounds = {
  legacyOverallCeiling: number;
  legacyOverallFloor: number;
  legacyPotentialCeiling: number;
  legacyPotentialFloor: number;
  maxOverall: number;
  maxPotential: number;
};

const RATING_BOUNDS_BY_LEVEL: Record<DivisionLevelCode, RatingBounds> = {
  D1: {
    legacyOverallCeiling: 99,
    legacyOverallFloor: 93,
    legacyPotentialCeiling: 99,
    legacyPotentialFloor: 93,
    maxOverall: 99,
    maxPotential: 99,
  },
  D2: {
    legacyOverallCeiling: 92,
    legacyOverallFloor: 72,
    legacyPotentialCeiling: 99,
    legacyPotentialFloor: 84,
    maxOverall: 78,
    maxPotential: 93,
  },
  NATIONAL1: {
    legacyOverallCeiling: 99,
    legacyOverallFloor: 93,
    legacyPotentialCeiling: 99,
    legacyPotentialFloor: 93,
    maxOverall: 99,
    maxPotential: 99,
  },
  NATIONAL2: {
    legacyOverallCeiling: 92,
    legacyOverallFloor: 72,
    legacyPotentialCeiling: 99,
    legacyPotentialFloor: 84,
    maxOverall: 78,
    maxPotential: 93,
  },
  NATIONAL3: {
    legacyOverallCeiling: 86,
    legacyOverallFloor: 66,
    legacyPotentialCeiling: 96,
    legacyPotentialFloor: 81,
    maxOverall: 72,
    maxPotential: 90,
  },
  REGIONAL: {
    legacyOverallCeiling: 78,
    legacyOverallFloor: 58,
    legacyPotentialCeiling: 92,
    legacyPotentialFloor: 75,
    maxOverall: 64,
    maxPotential: 84,
  },
  SECTOR: {
    legacyOverallCeiling: 82,
    legacyOverallFloor: 62,
    legacyPotentialCeiling: 94,
    legacyPotentialFloor: 78,
    maxOverall: 68,
    maxPotential: 87,
  },
  WILAYA: {
    legacyOverallCeiling: 70,
    legacyOverallFloor: 52,
    legacyPotentialCeiling: 90,
    legacyPotentialFloor: 70,
    maxOverall: 58,
    maxPotential: 80,
  },
};

export function normalizePlayerRatings(input: {
  divisionLevel?: DivisionLevelCode | null;
  overallBase?: number | null;
  overallCurrent: number;
  potential: number;
}) {
  const bounds = RATING_BOUNDS_BY_LEVEL[input.divisionLevel ?? 'WILAYA'];
  const maxPlayableOverall = Math.min(bounds.maxOverall, bounds.maxPotential);
  const cappedOverallCurrent = normalizeRatingOverflow({
    ceiling: bounds.legacyOverallCeiling,
    floor: bounds.legacyOverallFloor,
    max: maxPlayableOverall,
    value: input.overallCurrent,
  });
  const rawPotential = normalizeRatingOverflow({
    ceiling: bounds.legacyPotentialCeiling,
    floor: bounds.legacyPotentialFloor,
    max: bounds.maxPotential,
    value: input.potential,
  });
  const potentialFromOverall = cappedOverallCurrent + Math.round((bounds.maxPotential - bounds.maxOverall) * 0.8);
  const cappedPotential = clampRating(
    Math.round((rawPotential + potentialFromOverall) / 2),
    cappedOverallCurrent,
    bounds.maxPotential,
  );
  const cappedOverallBase = typeof input.overallBase === 'number'
    ? normalizeRatingOverflow({
        ceiling: bounds.legacyOverallCeiling,
        floor: bounds.legacyOverallFloor,
        max: Math.min(maxPlayableOverall, cappedPotential),
        value: input.overallBase,
      })
    : undefined;

  return {
    overallBase: cappedOverallBase,
    overallCurrent: Math.min(cappedOverallCurrent, cappedPotential),
    potential: cappedPotential,
  };
}

function normalizeRatingOverflow(input: {
  ceiling: number;
  floor: number;
  max: number;
  value: number;
}) {
  const value = Math.round(input.value);
  if (value <= input.max) {
    return clampRating(value, 1, input.max);
  }

  const legacyStart = input.max + 1;
  const legacyEnd = Math.max(legacyStart, input.ceiling);
  const ratio = (Math.min(value, legacyEnd) - legacyStart) / Math.max(1, legacyEnd - legacyStart);
  return clampRating(
    Math.round(input.floor + ratio * (input.max - input.floor)),
    input.floor,
    input.max,
  );
}

function clampRating(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}
