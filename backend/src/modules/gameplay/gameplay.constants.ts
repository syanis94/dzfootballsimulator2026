export type DivisionLevelCode =
  | 'D1'
  | 'D2'
  | 'NATIONAL1'
  | 'NATIONAL2'
  | 'NATIONAL3'
  | 'REGIONAL'
  | 'SECTOR'
  | 'WILAYA';

export type SalaryDivisionTier =
  | 'DIVISION_1'
  | 'DIVISION_2'
  | 'DIVISION_3'
  | 'REGIONAL'
  | 'WILAYA';

export type SalaryRange = {
  label: 'Division 1' | 'Division 2' | 'Division 3' | 'Régional' | 'Wilaya';
  maxMonthlySalary: number | null;
  medianMonthlySalary: number;
  minMonthlySalary: number;
  rank: number;
};

export const DIVISION_SALARY_RANGES = {
  WILAYA: {
    label: 'Wilaya',
    maxMonthlySalary: 100_000,
    medianMonthlySalary: 75_000,
    minMonthlySalary: 50_000,
    rank: 1,
  },
  REGIONAL: {
    label: 'Régional',
    maxMonthlySalary: 200_000,
    medianMonthlySalary: 150_000,
    minMonthlySalary: 100_000,
    rank: 2,
  },
  DIVISION_3: {
    label: 'Division 3',
    maxMonthlySalary: 500_000,
    medianMonthlySalary: 400_000,
    minMonthlySalary: 300_000,
    rank: 3,
  },
  DIVISION_2: {
    label: 'Division 2',
    maxMonthlySalary: 700_000,
    medianMonthlySalary: 600_000,
    minMonthlySalary: 500_000,
    rank: 4,
  },
  DIVISION_1: {
    label: 'Division 1',
    maxMonthlySalary: null,
    medianMonthlySalary: 900_000,
    minMonthlySalary: 700_000,
    rank: 5,
  },
} as const satisfies Record<SalaryDivisionTier, SalaryRange>;

export const PLAYER_DEVELOPMENT_CONSTANTS = {
  adaptationRecoveryBase: 0.35,
  adaptationRecoveryFormBonus: 0.15,
  adaptationRecoveryMaxPerMatch: 0.5,
  adaptationScoreRecoveryPerMatch: 12,
  ageDeclineCheckpointMatches: 4,
  fatigueHeavyThreshold: 70,
  formNeutral: 50,
  matchDeltaMax: 3,
  matchDeltaMin: -2,
  matchPerformanceBaseline: 6.8,
  matchPerformanceScale: 1.4,
  meanReversionMaxPerMatch: 0.4,
  meanReversionRate: 0.08,
  promotionShockBase: 8,
  promotionShockPerRank: 3,
  relegationBonusPerRank: 2,
  youngGrowthCheckpointMatches: 3,
} as const;

export const CLUB_FINANCE_CONSTANTS = {
  homeMatchesPerMonth: 2,
  payrollSafetyCashMultiplier: 1.2,
  pressureCashPayrollMultiplier: 2,
  pressureMoralePenalty: 2,
  pressureTriggerCycles: 3,
} as const;

export const DIVISION_FINANCE_DEFAULTS = {
  WILAYA: {
    monthlyRevenueBase: 20_000,
    sponsorMonthlyIncomeMinor: 35_000,
    sponsorTier: 'LOCAL',
    stadiumAvgAttendanceRate: 0.35,
    stadiumCapacity: 1_500,
    stadiumConcessionRate: 0.08,
    stadiumMaintenanceCostMinor: 15_000,
    stadiumTicketPriceMinor: 150,
  },
  REGIONAL: {
    monthlyRevenueBase: 45_000,
    sponsorMonthlyIncomeMinor: 90_000,
    sponsorTier: 'REGIONAL',
    stadiumAvgAttendanceRate: 0.42,
    stadiumCapacity: 3_000,
    stadiumConcessionRate: 0.1,
    stadiumMaintenanceCostMinor: 35_000,
    stadiumTicketPriceMinor: 220,
  },
  DIVISION_3: {
    monthlyRevenueBase: 120_000,
    sponsorMonthlyIncomeMinor: 250_000,
    sponsorTier: 'NATIONAL_BRONZE',
    stadiumAvgAttendanceRate: 0.48,
    stadiumCapacity: 6_000,
    stadiumConcessionRate: 0.12,
    stadiumMaintenanceCostMinor: 80_000,
    stadiumTicketPriceMinor: 320,
  },
  DIVISION_2: {
    monthlyRevenueBase: 220_000,
    sponsorMonthlyIncomeMinor: 450_000,
    sponsorTier: 'NATIONAL_SILVER',
    stadiumAvgAttendanceRate: 0.55,
    stadiumCapacity: 10_000,
    stadiumConcessionRate: 0.14,
    stadiumMaintenanceCostMinor: 150_000,
    stadiumTicketPriceMinor: 450,
  },
  DIVISION_1: {
    monthlyRevenueBase: 400_000,
    sponsorMonthlyIncomeMinor: 900_000,
    sponsorTier: 'NATIONAL_GOLD',
    stadiumAvgAttendanceRate: 0.65,
    stadiumCapacity: 18_000,
    stadiumConcessionRate: 0.16,
    stadiumMaintenanceCostMinor: 280_000,
    stadiumTicketPriceMinor: 650,
  },
} as const;

export function resolveSalaryDivisionTier(level: DivisionLevelCode | null | undefined): SalaryDivisionTier {
  switch (level) {
    case 'D1':
    case 'NATIONAL1':
      return 'DIVISION_1';
    case 'D2':
    case 'NATIONAL2':
      return 'DIVISION_2';
    case 'NATIONAL3':
    case 'SECTOR':
      return 'DIVISION_3';
    case 'REGIONAL':
      return 'REGIONAL';
    case 'WILAYA':
    default:
      return 'WILAYA';
  }
}

export function getDivisionSalaryRange(level: DivisionLevelCode | null | undefined): SalaryRange {
  return DIVISION_SALARY_RANGES[resolveSalaryDivisionTier(level)];
}

export function getDivisionFinanceConfig(level: DivisionLevelCode | null | undefined) {
  return DIVISION_FINANCE_DEFAULTS[resolveSalaryDivisionTier(level)];
}

export function getDivisionRank(level: DivisionLevelCode | null | undefined) {
  return getDivisionSalaryRange(level).rank;
}
