import type { Prisma } from '@prisma/client';

import { AppError } from '../../http/app-error.js';
import {
  FACILITY_MAX_LEVEL,
  FACILITY_TYPES,
  buildFacilityView,
  calculateFacilityUpgrade,
  getFacilityDefinition,
  type FacilityType,
} from './facilities-engine.js';
import type {
  FacilitiesClubRecord,
  FacilitiesOffice,
  FacilitiesRepository,
} from './facilities.types.js';

export class FacilitiesService {
  constructor(private readonly repository: FacilitiesRepository) {}

  async getMyClubFacilities(userId: string): Promise<FacilitiesOffice> {
    const club = await this.findClubOrThrow(userId);
    return buildFacilitiesOffice(club);
  }

  async upgradeFacility(userId: string, type: FacilityType) {
    const club = await this.findClubOrThrow(userId);
    const currentFacility = club.facilities.find((facility) => facility.type === type);
    const level = currentFacility?.level ?? 1;
    const upgrade = calculateFacilityUpgrade({
      budgetMinor: club.budgetMinor,
      level,
      type,
    });

    if (level >= FACILITY_MAX_LEVEL || upgrade.upgradeCostMinor === null) {
      throw new AppError('Cette installation est déjà au niveau maximum.', 400, 'FACILITY_MAX_LEVEL');
    }
    if (!upgrade.canUpgrade) {
      throw new AppError('Budget insuffisant pour améliorer cette installation.', 400, 'INSUFFICIENT_BUDGET');
    }

    const nextLevel = level + 1;
    await this.repository.upgradeFacility(club, {
      clubUpdate: buildClubUpdateForUpgrade(club, type, nextLevel),
      costMinor: upgrade.upgradeCostMinor,
      nextLevel,
      type,
    });

    return this.getMyClubFacilities(userId);
  }

  private async findClubOrThrow(userId: string) {
    const initialClub = await this.repository.findClubByOwnerId(userId);
    if (!initialClub) {
      throw new AppError('Aucun club trouvé pour gérer les installations.', 404, 'CLUB_NOT_FOUND');
    }

    if (initialClub.facilities.length < FACILITY_TYPES.length) {
      await this.repository.ensureDefaultFacilities(initialClub.id);
      const refreshedClub = await this.repository.findClubByOwnerId(userId);
      if (refreshedClub) {
        return refreshedClub;
      }
    }

    return initialClub;
  }
}

export function buildFacilitiesOffice(club: FacilitiesClubRecord): FacilitiesOffice {
  const levelsByType = new Map(club.facilities.map((facility) => [facility.type, facility.level]));
  const facilities = FACILITY_TYPES
    .map((type) =>
      buildFacilityView({
        budgetMinor: club.budgetMinor,
        level: levelsByType.get(type) ?? 1,
        type,
      }),
    )
    .sort((left, right) => left.sortOrder - right.sortOrder);

  return {
    budgetMinor: club.budgetMinor,
    club: {
      id: club.id,
      name: club.name,
    },
    facilities,
    maintenanceMinor: club.stadiumMaintenanceCostMinor,
  };
}

function buildClubUpdateForUpgrade(
  club: FacilitiesClubRecord,
  type: FacilityType,
  nextLevel: number,
): Prisma.ClubUpdateInput {
  const update = getFacilityDefinition(type).applyClubUpdate(nextLevel);

  if (type !== 'STADIUM') {
    return update;
  }

  return {
    ...update,
    stadiumCapacity: Math.max(club.stadiumCapacity, Number(update.stadiumCapacity ?? 0)),
    stadiumMaintenanceCostMinor: Math.max(
      club.stadiumMaintenanceCostMinor,
      Number(update.stadiumMaintenanceCostMinor ?? 0),
    ),
  };
}
