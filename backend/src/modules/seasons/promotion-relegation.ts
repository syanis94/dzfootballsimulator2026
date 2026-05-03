import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';

export const PROMOTION_RELEGATION_CONSTANTS = {
  promotionSlots: 3,
  relegationSlots: 3,
} as const;

export type PromotionRelegationMovementType = 'PROMOTED' | 'RELEGATED' | 'STAYED';

export type StandingInput = {
  clubId: string;
  clubName?: string;
  goalDifference: number;
  goalsFor: number;
  points: number;
};

export type RankedStanding<TStanding extends StandingInput = StandingInput> = TStanding & {
  position: number;
};

export type DivisionMovement = {
  clubId: string;
  currentLevel: DivisionLevelCode;
  divisionId: string;
  movement: PromotionRelegationMovementType;
  position: number;
  targetLevel: DivisionLevelCode;
};

export function rankStandings<TStanding extends StandingInput>(
  standings: readonly TStanding[],
): Array<RankedStanding<TStanding>> {
  return standings
    .slice()
    .sort(compareStandings)
    .map((standing, index) => ({
      ...standing,
      position: index + 1,
    }));
}

export function planPromotionRelegation(input: {
  divisionId: string;
  level: DivisionLevelCode;
  standings: readonly StandingInput[];
}): DivisionMovement[] {
  const rankedStandings = rankStandings(input.standings);
  const totalRows = rankedStandings.length;

  return rankedStandings.map((standing) => {
    const promotionTarget =
      standing.position <= PROMOTION_RELEGATION_CONSTANTS.promotionSlots
        ? getPromotionTargetLevel(input.level)
        : null;
    const relegationTarget =
      standing.position > Math.max(0, totalRows - PROMOTION_RELEGATION_CONSTANTS.relegationSlots)
        ? getRelegationTargetLevel(input.level)
        : null;

    if (promotionTarget) {
      return {
        clubId: standing.clubId,
        currentLevel: input.level,
        divisionId: input.divisionId,
        movement: 'PROMOTED',
        position: standing.position,
        targetLevel: promotionTarget,
      };
    }

    if (relegationTarget) {
      return {
        clubId: standing.clubId,
        currentLevel: input.level,
        divisionId: input.divisionId,
        movement: 'RELEGATED',
        position: standing.position,
        targetLevel: relegationTarget,
      };
    }

    return {
      clubId: standing.clubId,
      currentLevel: input.level,
      divisionId: input.divisionId,
      movement: 'STAYED',
      position: standing.position,
      targetLevel: input.level,
    };
  });
}

export function getPromotionTargetLevel(level: DivisionLevelCode): DivisionLevelCode | null {
  switch (level) {
    case 'D1':
    case 'NATIONAL1':
      return null;
    case 'D2':
    case 'NATIONAL2':
      return 'NATIONAL1';
    case 'NATIONAL3':
    case 'SECTOR':
      return 'NATIONAL2';
    case 'REGIONAL':
      return 'NATIONAL3';
    case 'WILAYA':
      return 'REGIONAL';
  }
}

export function getRelegationTargetLevel(level: DivisionLevelCode): DivisionLevelCode | null {
  switch (level) {
    case 'WILAYA':
      return null;
    case 'D1':
    case 'NATIONAL1':
      return 'NATIONAL2';
    case 'D2':
    case 'NATIONAL2':
      return 'NATIONAL3';
    case 'NATIONAL3':
    case 'SECTOR':
      return 'REGIONAL';
    case 'REGIONAL':
      return 'WILAYA';
  }
}

function compareStandings(left: StandingInput, right: StandingInput) {
  return (
    right.points - left.points ||
    right.goalDifference - left.goalDifference ||
    right.goalsFor - left.goalsFor ||
    (left.clubName ?? left.clubId).localeCompare(right.clubName ?? right.clubId)
  );
}
