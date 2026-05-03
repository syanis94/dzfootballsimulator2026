import {
  PLAYER_DEVELOPMENT_CONSTANTS,
  getDivisionRank,
  type DivisionLevelCode,
} from './gameplay.constants.js';

export type AgePeakBand = 'DECLINING' | 'DEVELOPING' | 'LATE_PRIME' | 'PRIME';

export type DevelopmentPlayer = {
  adaptationScore: number;
  age: number;
  agePeakBand: AgePeakBand;
  fatigue: number;
  form: number;
  id: string;
  matchesPlayedThisDivisionCycle: number;
  matchesSincePromotion: number | null;
  morale: number;
  overallBase: number;
  overallCurrent: number;
  potential: number;
  ratingTrendTags: string[];
};

export type PlayerMatchDevelopmentInput = {
  matchRating: number;
  minutesPlayed: number;
  player: DevelopmentPlayer;
};

export type PlayerDevelopmentComponents = {
  adaptationRecovery: number;
  ageBaseDelta: number;
  fatigue: number;
  form: number;
  matchPerformance: number;
  meanReversion: number;
  morale: number;
};

export type PlayerMatchDevelopmentResult = {
  components: PlayerDevelopmentComponents;
  delta: number;
  player: DevelopmentPlayer;
};

export type DivisionTransitionInput = {
  newDivisionLevel: DivisionLevelCode;
  oldDivisionLevel: DivisionLevelCode;
};

export function applyDivisionTransition(
  player: DevelopmentPlayer,
  transition: DivisionTransitionInput,
): DevelopmentPlayer {
  const oldRank = getDivisionRank(transition.oldDivisionLevel);
  const newRank = getDivisionRank(transition.newDivisionLevel);
  const rankDifference = newRank - oldRank;

  if (rankDifference > 0) {
    const penalty =
      PLAYER_DEVELOPMENT_CONSTANTS.promotionShockBase +
      PLAYER_DEVELOPMENT_CONSTANTS.promotionShockPerRank * rankDifference;

    return {
      ...player,
      adaptationScore: 0,
      matchesSincePromotion: 0,
      overallCurrent: clampInt(player.overallCurrent - penalty, 0, 100),
      ratingTrendTags: uniqueTags([...player.ratingTrendTags, '↓ Division adaptation']),
    };
  }

  if (rankDifference < 0) {
    const bonus = PLAYER_DEVELOPMENT_CONSTANTS.relegationBonusPerRank * Math.abs(rankDifference);
    return {
      ...player,
      adaptationScore: 100,
      matchesSincePromotion: null,
      overallCurrent: clampInt(player.overallCurrent + bonus, 0, Math.min(100, player.potential)),
      ratingTrendTags: uniqueTags([...player.ratingTrendTags, '↑ Morale']),
    };
  }

  return {
    ...player,
    agePeakBand: getAgePeakBand(player.age),
  };
}

export function calculatePlayerMatchDevelopment(
  input: PlayerMatchDevelopmentInput,
): PlayerMatchDevelopmentResult {
  const player = normalizeDevelopmentPlayer(input.player);
  const matchPerformance = clamp(
    (input.matchRating - PLAYER_DEVELOPMENT_CONSTANTS.matchPerformanceBaseline) /
      PLAYER_DEVELOPMENT_CONSTANTS.matchPerformanceScale,
    -2,
    2,
  );
  const formComponent =
    clamp((player.form - PLAYER_DEVELOPMENT_CONSTANTS.formNeutral) / 20, -1, 1) * 0.1;
  const moraleComponent = clamp((player.morale - 50) / 100, -0.2, 0.2);
  const fatigueComponent = calculateFatigueComponent(player, input.minutesPlayed);
  const meanReversion = clamp(
    (player.overallBase - player.overallCurrent) * PLAYER_DEVELOPMENT_CONSTANTS.meanReversionRate,
    -PLAYER_DEVELOPMENT_CONSTANTS.meanReversionMaxPerMatch,
    PLAYER_DEVELOPMENT_CONSTANTS.meanReversionMaxPerMatch,
  );
  const adaptationRecovery = calculateAdaptationRecovery(player);
  const ageBaseDelta = calculateAgeBaseDelta(player, input.matchRating, input.minutesPlayed);
  const rawDelta =
    matchPerformance +
    formComponent +
    moraleComponent +
    fatigueComponent +
    meanReversion +
    adaptationRecovery;
  const delta = clampInt(
    Math.round(rawDelta),
    PLAYER_DEVELOPMENT_CONSTANTS.matchDeltaMin,
    PLAYER_DEVELOPMENT_CONSTANTS.matchDeltaMax,
  );
  const nextBase = clampInt(player.overallBase + ageBaseDelta, 0, player.potential);
  const nextCurrent = clampInt(player.overallCurrent + delta, 0, Math.min(100, player.potential));
  const playedMatches = player.matchesPlayedThisDivisionCycle + (input.minutesPlayed > 0 ? 1 : 0);
  const nextAdaptationScore = player.matchesSincePromotion === null
    ? player.adaptationScore
    : clampInt(
        player.adaptationScore + PLAYER_DEVELOPMENT_CONSTANTS.adaptationScoreRecoveryPerMatch,
        0,
        100,
      );
  const nextMatchesSincePromotion = player.matchesSincePromotion === null
    ? null
    : player.matchesSincePromotion + 1;
  const trendTags = buildTrendTags({
    adaptationActive: player.matchesSincePromotion !== null && player.adaptationScore < 100,
    ageBaseDelta,
    fatigueComponent,
    matchPerformance,
    moraleComponent,
  });

  return {
    components: {
      adaptationRecovery,
      ageBaseDelta,
      fatigue: fatigueComponent,
      form: formComponent,
      matchPerformance,
      meanReversion,
      morale: moraleComponent,
    },
    delta,
    player: {
      ...player,
      adaptationScore: nextAdaptationScore,
      agePeakBand: getAgePeakBand(player.age),
      form: updateForm(player.form, input.matchRating),
      matchesPlayedThisDivisionCycle: playedMatches,
      matchesSincePromotion: nextAdaptationScore >= 100 ? null : nextMatchesSincePromotion,
      morale: updateMorale(player.morale, input.matchRating),
      overallBase: nextBase,
      overallCurrent: nextCurrent,
      ratingTrendTags: trendTags,
    },
  };
}

export function getAgePeakBand(age: number): AgePeakBand {
  if (age <= 24) return 'DEVELOPING';
  if (age <= 29) return 'PRIME';
  if (age <= 33) return 'LATE_PRIME';
  return 'DECLINING';
}

function normalizeDevelopmentPlayer(player: DevelopmentPlayer): DevelopmentPlayer {
  const potential = clampInt(player.potential, 0, 100);
  const overallBase = clampInt(player.overallBase, 0, potential);

  return {
    ...player,
    adaptationScore: clampInt(player.adaptationScore, 0, 100),
    agePeakBand: getAgePeakBand(player.age),
    form: clampInt(player.form, 0, 100),
    matchesPlayedThisDivisionCycle: Math.max(0, player.matchesPlayedThisDivisionCycle),
    morale: clampInt(player.morale, 0, 100),
    overallBase,
    overallCurrent: clampInt(player.overallCurrent, 0, potential),
    potential,
    ratingTrendTags: player.ratingTrendTags ?? [],
  };
}

function calculateFatigueComponent(player: DevelopmentPlayer, minutesPlayed: number) {
  if (minutesPlayed < 85 || player.fatigue < PLAYER_DEVELOPMENT_CONSTANTS.fatigueHeavyThreshold) {
    return 0;
  }

  return player.fatigue >= 85 ? -0.5 : -0.3;
}

function calculateAdaptationRecovery(player: DevelopmentPlayer) {
  if (player.matchesSincePromotion === null || player.adaptationScore >= 100) {
    return 0;
  }

  const formBonus = player.form > 60 ? PLAYER_DEVELOPMENT_CONSTANTS.adaptationRecoveryFormBonus : 0;
  return Math.min(
    PLAYER_DEVELOPMENT_CONSTANTS.adaptationRecoveryMaxPerMatch,
    PLAYER_DEVELOPMENT_CONSTANTS.adaptationRecoveryBase + formBonus,
  );
}

function calculateAgeBaseDelta(player: DevelopmentPlayer, matchRating: number, minutesPlayed: number) {
  const nextMatchNumber = player.matchesPlayedThisDivisionCycle + 1;

  if (
    player.age <= 24 &&
    player.overallBase < player.potential &&
    matchRating >= 7.5 &&
    player.form >= 60 &&
    player.morale >= 60 &&
    nextMatchNumber % PLAYER_DEVELOPMENT_CONSTANTS.youngGrowthCheckpointMatches === 0
  ) {
    return 1;
  }

  if (
    player.age >= 34 &&
    (minutesPlayed < 45 || matchRating < 6.2 || player.form < 45) &&
    nextMatchNumber % PLAYER_DEVELOPMENT_CONSTANTS.ageDeclineCheckpointMatches === 0
  ) {
    return -1;
  }

  return 0;
}

function updateForm(form: number, matchRating: number) {
  const delta = matchRating >= 7.5 ? 3 : matchRating >= 7 ? 2 : matchRating < 5.8 ? -3 : matchRating < 6.2 ? -2 : 0;
  return clampInt(form + delta, 0, 100);
}

function updateMorale(morale: number, matchRating: number) {
  const delta = matchRating >= 7.5 ? 2 : matchRating >= 7 ? 1 : matchRating < 5.8 ? -2 : matchRating < 6.2 ? -1 : 0;
  return clampInt(morale + delta, 0, 100);
}

function buildTrendTags(input: {
  adaptationActive: boolean;
  ageBaseDelta: number;
  fatigueComponent: number;
  matchPerformance: number;
  moraleComponent: number;
}) {
  const tags: string[] = [];
  if (input.matchPerformance > 0.25) tags.push('↑ Match form');
  if (input.ageBaseDelta > 0) tags.push('↑ Training');
  if (input.adaptationActive) tags.push('↓ Division adaptation');
  if (input.fatigueComponent < 0) tags.push('↓ Fatigue');
  if (input.moraleComponent > 0.04) tags.push('↑ Morale');
  return tags;
}

function uniqueTags(tags: string[]) {
  return Array.from(new Set(tags));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function clampInt(value: number, min: number, max: number) {
  return clamp(Math.round(value), min, max);
}
