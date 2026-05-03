import type { Prisma } from '@prisma/client';

import type { FacilityType, FacilityView } from './facilities-engine.js';

export type FacilityRecord = {
  level: number;
  type: FacilityType;
};

export type FacilitiesClubRecord = {
  budgetMinor: number;
  facilities: FacilityRecord[];
  id: string;
  name: string;
  stadiumCapacity: number;
  stadiumMaintenanceCostMinor: number;
};

export type FacilitiesOffice = {
  budgetMinor: number;
  club: {
    id: string;
    name: string;
  };
  facilities: FacilityView[];
  maintenanceMinor: number;
};

export type FacilitiesRepository = {
  ensureDefaultFacilities: (clubId: string) => Promise<void>;
  findClubByOwnerId: (userId: string) => Promise<FacilitiesClubRecord | null>;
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
