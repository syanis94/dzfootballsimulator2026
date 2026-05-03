import {
  CLUB_FINANCE_CONSTANTS,
  getDivisionFinanceConfig,
  type DivisionLevelCode,
} from './gameplay.constants.js';
import {
  defaultMatchBonuses,
  defaultTicketSettings,
} from '../finances/finance-engine.js';

export type BootstrapClubFinanceInput = {
  budgetMinor: number;
  divisionLevel: DivisionLevelCode;
  monthlySalaryBill: number;
  players: unknown[];
  stadiumName: string;
};

export type ClubFinanceSnapshot = {
  algeriaCupTicketPriceMinor: number;
  budgetMinor: number;
  championshipTicketPriceMinor: number;
  lastSalarySettlementSeasonId: string | null;
  matchDrawBonusMinor: number;
  matchWinBonusMinor: number;
  monthlyRevenueBase: number;
  monthlySalaryBill: number;
  payrollPressureCycles: number;
  sponsorMonthlyIncomeMinor: number;
  sponsorTier: string;
  stadiumAvgAttendanceRate: number;
  stadiumCapacity: number;
  stadiumConcessionRate: number;
  stadiumMaintenanceCostMinor: number;
  stadiumName: string;
  stadiumTicketPriceMinor: number;
  transferPressure: number;
  wilayaCupTicketPriceMinor: number;
};

type ClubEconomyInput = Pick<
  ClubFinanceSnapshot,
  | 'budgetMinor'
  | 'monthlyRevenueBase'
  | 'monthlySalaryBill'
  | 'payrollPressureCycles'
  | 'sponsorMonthlyIncomeMinor'
  | 'sponsorTier'
  | 'stadiumAvgAttendanceRate'
  | 'stadiumCapacity'
  | 'stadiumConcessionRate'
  | 'stadiumMaintenanceCostMinor'
  | 'stadiumName'
  | 'stadiumTicketPriceMinor'
  | 'transferPressure'
>;

export type ClubEconomySummary = {
  budgetMinor: number;
  maintenanceMinor: number;
  monthlyIncomeMinor: number;
  monthlyRevenueBase: number;
  monthlySalaryBill: number;
  netBalanceMinor: number;
  payrollPressureCycles: number;
  sponsorIncomeMinor: number;
  sponsorTier: string;
  stadiumCapacity: number;
  stadiumIncomeMinor: number;
  stadiumTicketPriceMinor: number;
  transferPressure: number;
};

export function bootstrapClubFinance(input: BootstrapClubFinanceInput): ClubFinanceSnapshot {
  const config = getDivisionFinanceConfig(input.divisionLevel);
  const cashFloor = Math.round(input.monthlySalaryBill * CLUB_FINANCE_CONSTANTS.payrollSafetyCashMultiplier);
  const ticketSettings = defaultTicketSettings({
    divisionLevel: input.divisionLevel,
    stadiumTicketPriceMinor: config.stadiumTicketPriceMinor,
  });
  const matchBonuses = defaultMatchBonuses({
    divisionLevel: input.divisionLevel,
  });

  return {
    algeriaCupTicketPriceMinor: ticketSettings.algeriaCupTicketPriceMinor,
    budgetMinor: Math.max(input.budgetMinor, cashFloor),
    championshipTicketPriceMinor: ticketSettings.championshipTicketPriceMinor,
    lastSalarySettlementSeasonId: null,
    matchDrawBonusMinor: matchBonuses.drawBonusMinor,
    matchWinBonusMinor: matchBonuses.winBonusMinor,
    monthlyRevenueBase: config.monthlyRevenueBase,
    monthlySalaryBill: input.monthlySalaryBill,
    payrollPressureCycles: 0,
    sponsorMonthlyIncomeMinor: config.sponsorMonthlyIncomeMinor,
    sponsorTier: config.sponsorTier,
    stadiumAvgAttendanceRate: config.stadiumAvgAttendanceRate,
    stadiumCapacity: config.stadiumCapacity,
    stadiumConcessionRate: config.stadiumConcessionRate,
    stadiumMaintenanceCostMinor: config.stadiumMaintenanceCostMinor,
    stadiumName: input.stadiumName,
    stadiumTicketPriceMinor: config.stadiumTicketPriceMinor,
    transferPressure: 0,
    wilayaCupTicketPriceMinor: ticketSettings.wilayaCupTicketPriceMinor,
  };
}

export function calculateClubEconomySummary(club: ClubEconomyInput): ClubEconomySummary {
  const stadiumIncomeMinor = calculateMonthlyStadiumIncome(club);
  const monthlyIncomeMinor =
    club.monthlyRevenueBase + club.sponsorMonthlyIncomeMinor + stadiumIncomeMinor;

  return {
    budgetMinor: club.budgetMinor,
    maintenanceMinor: club.stadiumMaintenanceCostMinor,
    monthlyIncomeMinor,
    monthlyRevenueBase: club.monthlyRevenueBase,
    monthlySalaryBill: club.monthlySalaryBill,
    netBalanceMinor: monthlyIncomeMinor - club.monthlySalaryBill - club.stadiumMaintenanceCostMinor,
    payrollPressureCycles: club.payrollPressureCycles,
    sponsorIncomeMinor: club.sponsorMonthlyIncomeMinor,
    sponsorTier: club.sponsorTier,
    stadiumCapacity: club.stadiumCapacity,
    stadiumIncomeMinor,
    stadiumTicketPriceMinor: club.stadiumTicketPriceMinor,
    transferPressure: club.transferPressure,
  };
}

export function calculateMonthlyStadiumIncome(club: Pick<
  ClubFinanceSnapshot,
  'stadiumAvgAttendanceRate' | 'stadiumCapacity' | 'stadiumConcessionRate' | 'stadiumTicketPriceMinor'
>) {
  const attendance = club.stadiumCapacity * clamp(club.stadiumAvgAttendanceRate, 0, 1);
  const ticketRevenue =
    attendance * club.stadiumTicketPriceMinor * CLUB_FINANCE_CONSTANTS.homeMatchesPerMonth;
  const concessionRevenue = ticketRevenue * clamp(club.stadiumConcessionRate, 0, 1);

  return Math.round(ticketRevenue + concessionRevenue);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
