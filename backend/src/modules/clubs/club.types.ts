import type { ClubResolvedAssets } from './club-assets.js';

export type Club = {
  awayKitId: string;
  budgetMinor?: number;
  city: string;
  createdAt: Date;
  crestId: string;
  divisionId: string | null;
  divisionName?: string | null;
  economySummary?: {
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
  homeKitId: string;
  id: string;
  kind: 'BOT' | 'HUMAN';
  name: string;
  needsInterview: boolean;
  ownerId: string | null;
  previousBotName: string | null;
  regionName: string | null;
  sector: 'EST' | 'NORD' | 'OUEST' | 'SUD' | null;
  squadAverageOverall: number;
  stadiumName: string;
  teamOverall: number;
  ultrasName: string;
  updatedAt: Date;
  wilaya: string;
};

export type CreateClubInput = {
  awayKitId: string;
  city: string;
  crestId: string;
  homeKitId: string;
  name: string;
  stadiumName: string;
  ultrasName: string;
  wilaya: string;
};

export type UpdateClubInput = Pick<
  CreateClubInput,
  'awayKitId' | 'crestId' | 'homeKitId' | 'name' | 'stadiumName' | 'ultrasName'
>;

export type PublicClub = Omit<Club, 'createdAt' | 'ownerId' | 'updatedAt'> & {
  assets: ClubResolvedAssets;
  awayKitUrl: string | null;
  crestUrl: string | null;
  foundedAt: string;
  homeKitUrl: string | null;
};

export type ClubRepository = {
  createForUser: (userId: string, input: CreateClubInput) => Promise<Club>;
  findByOwnerId: (userId: string) => Promise<Club | null>;
  updateForOwnerId: (userId: string, input: UpdateClubInput) => Promise<Club | null>;
};
