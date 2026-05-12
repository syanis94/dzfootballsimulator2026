import type { Prisma } from '@prisma/client';

import type { ClubBoostType, FacilityBoostBalanceView, FacilityType, FacilityView } from './facilities-engine.js';

export type BoostBalanceRecord = {
  balance: number;
  lastGeneratedAt: Date | null;
  pending: number;
  type: ClubBoostType;
};

export type FacilityRecord = {
  level: number;
  type: FacilityType;
};

export type FacilitiesClubRecord = {
  boostBalances: BoostBalanceRecord[];
  budgetMinor: number;
  facilities: FacilityRecord[];
  id: string;
  name: string;
  stadiumCapacity: number;
  stadiumMaintenanceCostMinor: number;
};

export type FacilitiesOffice = {
  boostBalances: FacilityBoostBalanceView[];
  budgetMinor: number;
  club: {
    id: string;
    name: string;
  };
  facilities: FacilityView[];
  maintenanceMinor: number;
};

export type FacilitiesRepository = {
  claimBoostBalance: (clubId: string, type: ClubBoostType) => Promise<void>;
  ensureDefaultFacilities: (clubId: string) => Promise<void>;
  ensureDefaultBoostBalances: (clubId: string) => Promise<void>;
  findClubByOwnerId: (userId: string) => Promise<FacilitiesClubRecord | null>;
  incrementPendingBoosts: (
    clubId: string,
    input: Array<{
      amount: number;
      generatedAt: Date;
      maxPending: number;
      type: ClubBoostType;
    }>,
  ) => Promise<void>;
  notifyBoostGenerated: (input: {
    actionLabel: string;
    body: string;
    clubId: string;
    createdAt: Date;
    fingerprint: string;
    metadata: {
      amount: number;
      boostType: ClubBoostType;
      installationId: string;
      route: string;
      source: 'FACILITY_BOOST';
    };
    priority: 'HIGH' | 'LOW' | 'MEDIUM';
    summary: string;
    title: string;
  }) => Promise<void>;
  upgradeFacility: (
    club: FacilitiesClubRecord,
    input: {
      clubUpdate: Prisma.ClubUpdateInput;
      costMinor: number;
      nextLevel: number;
      type: FacilityType;
    },
  ) => Promise<void>;
};
