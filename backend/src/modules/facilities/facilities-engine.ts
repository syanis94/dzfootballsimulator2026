import type { Prisma } from '@prisma/client';

export const FACILITY_TYPES = ['STADIUM', 'INFIRMARY', 'TRAINING_CENTER', 'ACADEMY'] as const;
export const BOOST_TYPES = ['ATTRIBUTE', 'CARE', 'FATIGUE', 'MORALE'] as const;
export const FACILITY_MAX_LEVEL = 20;
export const BOOST_PENDING_CAP = 10;
export const BOOST_DAILY_CAP = 12;
export const BOOST_INITIAL_BALANCE = 10;
export const CONDITION_RECOVERY_POINTS = 30;
export const CONDITION_RECOVERY_BASE_INTERVAL_HOURS = 5;
export const CONDITION_RECOVERY_MIN_INTERVAL_HOURS = 2;

export type FacilityType = typeof FACILITY_TYPES[number];
export type ClubBoostType = typeof BOOST_TYPES[number];
export type FacilityCategory = 'MEDICAL' | 'STADIUM' | 'SPORTING' | 'YOUTH';

export type FacilityDefinition = {
  applyClubUpdate: (level: number) => Prisma.ClubUpdateInput;
  baseUpgradeCostMinor: number;
  category: FacilityCategory;
  description: string;
  effectLabel: (level: number) => string;
  label: string;
  sortOrder: number;
  upgradeGrowth: number;
};

export type FacilityView = {
  canUpgrade: boolean;
  category: FacilityCategory;
  description: string;
  effectLabel: string;
  label: string;
  level: number;
  maxLevel: number;
  nextEffectLabel: string | null;
  sortOrder: number;
  type: FacilityType;
  upgradeCostMinor: number | null;
};

export type FacilityBoostBalanceView = {
  balance: number;
  dailyAmount: number;
  label: string;
  maxPending: number;
  pending: number;
  type: ClubBoostType;
};

export const FACILITY_DEFINITIONS: Record<FacilityType, FacilityDefinition> = {
  STADIUM: {
    applyClubUpdate: (level) => ({
      stadiumCapacity: getStadiumCapacity(level),
      stadiumMaintenanceCostMinor: getStadiumMaintenanceCost(level),
    }),
    baseUpgradeCostMinor: 180_000,
    category: 'STADIUM',
    description: 'Capacité, billetterie et coût d’entretien du stade.',
    effectLabel: (level) => `${formatNumber(getStadiumCapacity(level))} places · entretien ${formatNumber(getStadiumMaintenanceCost(level))} DZD`,
    label: 'Stade',
    sortOrder: 1,
    upgradeGrowth: 1.55,
  },
  INFIRMARY: {
    applyClubUpdate: () => ({}),
    baseUpgradeCostMinor: 110_000,
    category: 'MEDICAL',
    description: 'Récupération, fatigue et gestion des blessures.',
    effectLabel: (level) => `Récupération ${CONDITION_RECOVERY_POINTS}% / ${formatHours(getConditionRecoveryIntervalHours(level))}h · risque blessure -${level * 2}%`,
    label: 'Infirmerie',
    sortOrder: 2,
    upgradeGrowth: 1.42,
  },
  TRAINING_CENTER: {
    applyClubUpdate: () => ({}),
    baseUpgradeCostMinor: 150_000,
    category: 'SPORTING',
    description: 'Progression quotidienne, forme et travail tactique.',
    effectLabel: (level) => `Progression +${level * 2}% · forme +${Math.ceil(level / 2)}`,
    label: "Centre d'entraînement",
    sortOrder: 3,
    upgradeGrowth: 1.48,
  },
  ACADEMY: {
    applyClubUpdate: () => ({}),
    baseUpgradeCostMinor: 120_000,
    category: 'YOUTH',
    description: 'Développement des jeunes et potentiel futur.',
    effectLabel: (level) => `Jeunes +${level * 2}% · potentiel +${Math.ceil(level / 3)}`,
    label: 'Centre de formation',
    sortOrder: 4,
    upgradeGrowth: 1.4,
  },
};

export function getFacilityDefinition(type: FacilityType) {
  return FACILITY_DEFINITIONS[type];
}

export function buildFacilityView(input: {
  budgetMinor: number;
  level: number;
  type: FacilityType;
}): FacilityView {
  const definition = getFacilityDefinition(input.type);
  const upgrade = calculateFacilityUpgrade(input);
  const nextLevel = input.level >= FACILITY_MAX_LEVEL ? null : input.level + 1;

  return {
    canUpgrade: upgrade.canUpgrade,
    category: definition.category,
    description: definition.description,
    effectLabel: definition.effectLabel(input.level),
    label: definition.label,
    level: input.level,
    maxLevel: FACILITY_MAX_LEVEL,
    nextEffectLabel: nextLevel ? definition.effectLabel(nextLevel) : null,
    sortOrder: definition.sortOrder,
    type: input.type,
    upgradeCostMinor: upgrade.upgradeCostMinor,
  };
}

export function calculateFacilityUpgrade(input: {
  budgetMinor: number;
  level: number;
  type: FacilityType;
}) {
  const upgradeCostMinor = calculateUpgradeCost(input.type, input.level);

  return {
    canUpgrade: upgradeCostMinor !== null && input.budgetMinor >= upgradeCostMinor,
    upgradeCostMinor,
  };
}

export function calculateUpgradeCost(type: FacilityType, level: number) {
  if (level >= FACILITY_MAX_LEVEL) {
    return null;
  }

  const definition = getFacilityDefinition(type);
  return roundToNearest(definition.baseUpgradeCostMinor * (definition.upgradeGrowth ** (level - 1)), 10_000);
}

export function buildFacilityBoostDailyAmounts(levelsByType: Map<FacilityType, number>): Record<ClubBoostType, number> {
  const infirmaryLevel = getBoostDailyAmount(levelsByType.get('INFIRMARY'));
  const trainingLevel = getBoostDailyAmount(levelsByType.get('TRAINING_CENTER'));
  const academyLevel = getBoostDailyAmount(levelsByType.get('ACADEMY'));

  return {
    ATTRIBUTE: trainingLevel,
    CARE: infirmaryLevel,
    FATIGUE: infirmaryLevel,
    MORALE: academyLevel,
  };
}

export function calculateCappedBoostGeneration(input: {
  dailyAmount: number;
  elapsedDays: number;
  pending: number;
  maxPending?: number;
}) {
  if (input.dailyAmount <= 0 || input.elapsedDays <= 0) {
    return {
      amount: 0,
      shouldMarkGenerated: false,
    };
  }

  return {
    amount: Math.max(0, Math.min(input.elapsedDays * input.dailyAmount, (input.maxPending ?? BOOST_PENDING_CAP) - input.pending)),
    shouldMarkGenerated: true,
  };
}

export function buildBoostBalanceViews(input: {
  balances: Array<{
    balance: number;
    pending: number;
    type: ClubBoostType;
  }>;
  dailyAmounts: Record<ClubBoostType, number>;
  maxPendingByType?: Partial<Record<ClubBoostType, number>>;
}): FacilityBoostBalanceView[] {
  const balanceByType = new Map(input.balances.map((balance) => [balance.type, balance]));

  return BOOST_TYPES.map((type) => {
    const balance = balanceByType.get(type);

    return {
      balance: balance?.balance ?? 0,
      dailyAmount: input.dailyAmounts[type],
      label: getBoostLabel(type),
      maxPending: input.maxPendingByType?.[type] ?? BOOST_PENDING_CAP,
      pending: balance?.pending ?? 0,
      type,
    };
  });
}

export function getBoostPendingCap(level: number | undefined) {
  const normalizedLevel = normalizeFacilityLevel(level);

  if (normalizedLevel <= 10) {
    return BOOST_PENDING_CAP;
  }

  return Math.min(12, BOOST_PENDING_CAP + Math.ceil((normalizedLevel - 10) / 5));
}

export function getConditionRecoveryIntervalHours(level: number | undefined) {
  const normalizedLevel = normalizeFacilityLevel(level);
  const speedGain =
    ((normalizedLevel - 1) / (FACILITY_MAX_LEVEL - 1)) *
    (CONDITION_RECOVERY_BASE_INTERVAL_HOURS - CONDITION_RECOVERY_MIN_INTERVAL_HOURS);

  return roundToPrecision(CONDITION_RECOVERY_BASE_INTERVAL_HOURS - speedGain, 2);
}

export function countElapsedGenerationDays(lastGeneratedAt: Date | null, now: Date) {
  if (!lastGeneratedAt) {
    return 1;
  }

  return Math.max(0, getAlgeriaDayIndex(now) - getAlgeriaDayIndex(lastGeneratedAt));
}

function getBoostLabel(type: ClubBoostType) {
  switch (type) {
    case 'ATTRIBUTE':
      return 'Boost attribut';
    case 'CARE':
      return 'Boost soins';
    case 'FATIGUE':
      return 'Boost fatigue';
    case 'MORALE':
      return 'Boost moral';
  }
}

function getBoostDailyAmount(level: number | undefined) {
  const normalizedLevel = normalizeFacilityLevel(level);
  const scaledAmount = 1 + ((normalizedLevel - 1) / (FACILITY_MAX_LEVEL - 1)) * (BOOST_DAILY_CAP - 1);

  return Math.max(1, Math.min(BOOST_DAILY_CAP, Math.round(scaledAmount)));
}

function normalizeFacilityLevel(level: number | undefined) {
  return Math.max(1, Math.min(FACILITY_MAX_LEVEL, Math.round(level ?? 1)));
}

function getAlgeriaDayIndex(date: Date) {
  return Math.floor((date.getTime() + 3_600_000) / 86_400_000);
}

function getStadiumCapacity(level: number) {
  const previousLevels = Math.max(0, level - 1);
  const growthBonus = (previousLevels * Math.max(0, previousLevels - 1) * 200) / 2;

  return 1_500 + previousLevels * 700 + growthBonus;
}

function getStadiumMaintenanceCost(level: number) {
  const previousLevels = Math.max(0, level - 1);
  const growthBonus = (previousLevels * Math.max(0, previousLevels - 1) * 1_000) / 2;

  return 15_000 + previousLevels * 7_000 + growthBonus;
}

function roundToNearest(value: number, nearest: number) {
  return Math.round(value / nearest) * nearest;
}

function roundToPrecision(value: number, precision: number) {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

function formatNumber(value: number) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatHours(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace('.', ',');
}
