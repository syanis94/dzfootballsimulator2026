import type { PrismaClient } from '@prisma/client';

import { createFinanceTransaction } from '../finances/finance.repository.js';
import { FACILITY_TYPES, getFacilityDefinition, type FacilityType } from './facilities-engine.js';
import type { FacilitiesRepository } from './facilities.types.js';

export function createFacilitiesRepository(prisma: PrismaClient): FacilitiesRepository {
  return {
    async ensureDefaultFacilities(clubId) {
      await prisma.clubFacility.createMany({
        data: FACILITY_TYPES.map((type) => ({
          clubId,
          level: 1,
          type,
        })),
        skipDuplicates: true,
      });
    },
    async findClubByOwnerId(userId) {
      const club = await prisma.club.findFirst({
        include: {
          facilities: {
            orderBy: {
              type: 'asc',
            },
          },
        },
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      if (!club) {
        return null;
      }

      return {
        budgetMinor: club.budgetMinor,
        facilities: club.facilities.map((facility) => ({
          level: facility.level,
          type: facility.type as FacilityType,
        })),
        id: club.id,
        name: club.name,
        stadiumCapacity: club.stadiumCapacity,
        stadiumMaintenanceCostMinor: club.stadiumMaintenanceCostMinor,
      };
    },
    async upgradeFacility(club, input) {
      const definition = getFacilityDefinition(input.type);

      await prisma.$transaction(async (tx) => {
        await tx.clubFacility.upsert({
          create: {
            clubId: club.id,
            level: input.nextLevel,
            type: input.type,
          },
          update: {
            level: input.nextLevel,
          },
          where: {
            clubId_type: {
              clubId: club.id,
              type: input.type,
            },
          },
        });
        await createFinanceTransaction(tx, {
          amountMinor: -input.costMinor,
          clubId: club.id,
          label: `Amélioration ${definition.label} niveau ${input.nextLevel}`,
          metadata: {
            facilityType: input.type,
            nextLevel: input.nextLevel,
          },
          type: 'FACILITY_UPGRADE',
        });
        await tx.club.update({
          data: {
            ...input.clubUpdate,
            budgetMinor: {
              decrement: input.costMinor,
            },
          },
          where: {
            id: club.id,
          },
        });
      });
    },
  };
}
