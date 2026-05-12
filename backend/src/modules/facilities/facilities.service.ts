import type { Prisma } from '@prisma/client';

import { AppError } from '../../http/app-error.js';
import {
  BOOST_TYPES,
  FACILITY_MAX_LEVEL,
  FACILITY_TYPES,
  buildBoostBalanceViews,
  buildFacilityBoostDailyAmounts,
  buildFacilityView,
  calculateCappedBoostGeneration,
  calculateFacilityUpgrade,
  countElapsedGenerationDays,
  getFacilityDefinition,
  getBoostPendingCap,
  type ClubBoostType,
  type FacilityType,
} from './facilities-engine.js';
import type {
  FacilitiesClubRecord,
  FacilitiesOffice,
  FacilitiesRepository,
} from './facilities.types.js';

export class FacilitiesService {
  constructor(private readonly repository: FacilitiesRepository) {}

  async getMyClubFacilities(userId: string, now = new Date()): Promise<FacilitiesOffice> {
    const club = await this.findClubOrThrow(userId);
    await this.generatePendingBoosts(club, now);
    const refreshedClub = await this.findClubOrThrow(userId);

    return buildFacilitiesOffice(refreshedClub);
  }

  async claimGeneratedBoost(userId: string, type: ClubBoostType, now = new Date()): Promise<FacilitiesOffice> {
    const club = await this.findClubOrThrow(userId);
    await this.generatePendingBoosts(club, now);
    await this.repository.claimBoostBalance(club.id, type);

    return this.getMyClubFacilities(userId, now);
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

    if (initialClub.facilities.length < FACILITY_TYPES.length || initialClub.boostBalances.length < BOOST_TYPES.length) {
      await this.repository.ensureDefaultFacilities(initialClub.id);
      await this.repository.ensureDefaultBoostBalances(initialClub.id);
      const refreshedClub = await this.repository.findClubByOwnerId(userId);
      if (refreshedClub) {
        return refreshedClub;
      }
    }

    return initialClub;
  }

  private async generatePendingBoosts(club: FacilitiesClubRecord, now: Date) {
    const levelsByType = new Map(club.facilities.map((facility) => [facility.type, facility.level]));
    const dailyAmounts = buildFacilityBoostDailyAmounts(levelsByType);
    const boostMaxPendingByType: Record<ClubBoostType, number> = {
      ATTRIBUTE: getBoostPendingCap(levelsByType.get('TRAINING_CENTER')),
      CARE: getBoostPendingCap(levelsByType.get('INFIRMARY')),
      FATIGUE: getBoostPendingCap(levelsByType.get('INFIRMARY')),
      MORALE: getBoostPendingCap(levelsByType.get('ACADEMY')),
    };
    const balancesByType = new Map(club.boostBalances.map((balance) => [balance.type, balance]));
    const updates = BOOST_TYPES.flatMap((type) => {
      const dailyAmount = dailyAmounts[type];
      if (dailyAmount <= 0) {
        return [];
      }

      const currentBalance = balancesByType.get(type);
      const elapsedDays = countElapsedGenerationDays(currentBalance?.lastGeneratedAt ?? null, now);
      const generation = calculateCappedBoostGeneration({
        dailyAmount,
        elapsedDays,
        pending: currentBalance?.pending ?? 0,
        maxPending: boostMaxPendingByType[type],
      });
      if (!generation.shouldMarkGenerated) {
        return [];
      }

      return [
        {
          amount: generation.amount,
          generatedAt: now,
          maxPending: boostMaxPendingByType[type],
          type,
        },
      ];
    });

    if (updates.length > 0) {
      await this.repository.incrementPendingBoosts(club.id, updates);
      await Promise.all(
        updates
          .filter((update) => update.amount > 0)
          .map((update) => this.repository.notifyBoostGenerated(buildBoostGeneratedMail(club.id, update))),
      );
    }
  }
}

function buildBoostGeneratedMail(
  clubId: string,
  update: {
    amount: number;
    generatedAt: Date;
    type: ClubBoostType;
  },
) {
  const presentation = boostMailPresentationByType[update.type];
  const amountLabel = `+${update.amount}`;

  return {
    actionLabel: 'Voir',
    body: `${presentation.label} ${amountLabel} est prêt dans ${presentation.installationLabel}. Ouvrez l'installation pour récupérer le stock et l'ajouter à vos ressources disponibles.`,
    clubId,
    createdAt: update.generatedAt,
    fingerprint: `facility-boost:${update.type}:${getAlgeriaDateKey(update.generatedAt)}`,
    metadata: {
      amount: update.amount,
      boostType: update.type,
      installationId: presentation.installationId,
      route: presentation.route,
      source: 'FACILITY_BOOST' as const,
    },
    priority: 'MEDIUM' as const,
    summary: `${presentation.label} ${amountLabel} généré. Récupération disponible dans ${presentation.installationLabel}.`,
    title: `${presentation.label} disponible`,
  };
}

const boostMailPresentationByType: Record<ClubBoostType, {
  installationId: string;
  installationLabel: string;
  label: string;
  route: string;
}> = {
  ATTRIBUTE: {
    installationId: 'training',
    installationLabel: "le centre d'entraînement",
    label: 'Boost attribut',
    route: '/club/installations/training',
  },
  CARE: {
    installationId: 'infirmary',
    installationLabel: "l'infirmerie",
    label: 'Boost soins',
    route: '/club/installations/infirmary',
  },
  FATIGUE: {
    installationId: 'infirmary',
    installationLabel: "l'infirmerie",
    label: 'Boost fatigue',
    route: '/club/installations/infirmary',
  },
  MORALE: {
    installationId: 'academy',
    installationLabel: 'le centre de formation',
    label: 'Boost moral',
    route: '/club/installations/academy',
  },
};

function getAlgeriaDateKey(date: Date) {
  return new Date(date.getTime() + 3_600_000).toISOString().slice(0, 10);
}

export function buildFacilitiesOffice(club: FacilitiesClubRecord): FacilitiesOffice {
  const levelsByType = new Map(club.facilities.map((facility) => [facility.type, facility.level]));
  const dailyAmounts = buildFacilityBoostDailyAmounts(levelsByType);
  const boostMaxPendingByType: Record<ClubBoostType, number> = {
    ATTRIBUTE: getBoostPendingCap(levelsByType.get('TRAINING_CENTER')),
    CARE: getBoostPendingCap(levelsByType.get('INFIRMARY')),
    FATIGUE: getBoostPendingCap(levelsByType.get('INFIRMARY')),
    MORALE: getBoostPendingCap(levelsByType.get('ACADEMY')),
  };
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
    boostBalances: buildBoostBalanceViews({
      balances: club.boostBalances,
      dailyAmounts,
      maxPendingByType: boostMaxPendingByType,
    }),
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
