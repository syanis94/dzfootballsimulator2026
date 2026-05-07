import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';
import type {
  FinanceTransactionDraft,
  FinanceGuidance,
  MatchBonusSettings,
  SponsorOffer,
  TicketSettings,
} from './finance-engine.js';

export type ActiveCupTicketSetting = {
  key: 'algeriaCupTicketPriceMinor' | 'wilayaCupTicketPriceMinor';
  label: string;
  priceMinor: number;
};

export type FinanceClubRecord = {
  algeriaCupTicketPriceMinor: number;
  budgetMinor: number;
  championshipTicketPriceMinor: number;
  divisionLevel: DivisionLevelCode;
  id: string;
  lastSalarySettlementSeasonId: string | null;
  matchDrawBonusMinor: number;
  matchWinBonusMinor: number;
  monthlyRevenueBase: number;
  monthlySalaryBill: number;
  name: string;
  reputation: number;
  sponsorMonthlyIncomeMinor: number;
  sponsorExpiresAt: Date | null;
  sponsorTier: string;
  stadiumAvgAttendanceRate: number;
  stadiumCapacity: number;
  stadiumConcessionRate: number;
  stadiumMaintenanceCostMinor: number;
  stadiumTicketPriceMinor: number;
  wilayaCupTicketPriceMinor: number;
};

export type FinanceTransactionRecord = FinanceTransactionDraft & {
  createdAt: Date;
  id: string;
  metadata?: Record<string, unknown>;
};

export type FinanceOffice = {
  activeCupTicket: ActiveCupTicketSetting;
  accounting: {
    budgetMinor: number;
    ledgerExpenseMinor: number;
    ledgerNetMinor: number;
    ledgerRevenueMinor: number;
    maintenanceMinor: number;
    projectedBaseRevenueMinor: number;
    projectedExpenseBeforeSalaryMinor: number;
    projectedNetAfterSeasonSalaryMinor: number;
    projectedNetBeforeSalaryMinor: number;
    projectedRevenueMinor: number;
    projectedSponsorIncomeMinor: number;
    projectedStadiumIncomeMinor: number;
    seasonSalaryDueMinor: number;
  };
  club: {
    id: string;
    name: string;
  };
  guidance: FinanceGuidance;
  matchBonuses: MatchBonusSettings;
  recentTransactions: FinanceTransactionRecord[];
  sponsors: {
    availableOffers: SponsorOffer[];
    contractExpiresAt: Date | null;
    contractLocked: boolean;
    current: SponsorOffer | null;
  };
  ticketSettings: TicketSettings;
};

export type FinanceRepository = {
  findClubFinanceByOwnerId: (userId: string) => Promise<FinanceClubRecord | null>;
  listRecentTransactions: (clubId: string) => Promise<FinanceTransactionRecord[]>;
  recordTransaction: (input: FinanceTransactionDraft) => Promise<void>;
  settleMonthlyMaintenance: (input: FinanceTransactionDraft & { metadata: { periodKey: string } }) => Promise<boolean>;
  updateMatchBonuses: (clubId: string, input: MatchBonusSettings) => Promise<void>;
  updateSponsor: (
    clubId: string,
    input: {
      sponsorMonthlyIncomeMinor: number;
      sponsorExpiresAt: Date;
      sponsorTier: string;
    },
  ) => Promise<void>;
  updateTicketSettings: (clubId: string, input: TicketSettings) => Promise<void>;
};
