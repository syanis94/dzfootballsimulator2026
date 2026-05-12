import type { Prisma, PrismaClient } from '@prisma/client';

import { createFinanceTransaction } from '../finances/finance.repository.js';
import { BOOST_INITIAL_BALANCE, BOOST_TYPES, FACILITY_TYPES, getFacilityDefinition, type ClubBoostType, type FacilityType } from './facilities-engine.js';
import type { FacilitiesRepository } from './facilities.types.js';

export function createFacilitiesRepository(prisma: PrismaClient): FacilitiesRepository {
  return {
    async claimBoostBalance(clubId, type) {
      await ensureBoostBalance(prisma, clubId, type);
      await prisma.$executeRaw`
        UPDATE "ClubBoostBalance"
        SET "balance" = "balance" + "pending",
            "pending" = 0,
            "updatedAt" = ${new Date()}
        WHERE "clubId" = ${clubId} AND "type" = ${type}
      `;
    },
    async ensureDefaultBoostBalances(clubId) {
      for (const type of BOOST_TYPES) {
        await ensureBoostBalance(prisma, clubId, type);
      }
    },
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
      const boostBalances = await readBoostBalances(prisma, club.id);

      return {
        boostBalances: boostBalances
          .filter((balance) => isClubBoostType(balance.type))
          .map((balance) => ({
            balance: balance.balance,
            lastGeneratedAt: balance.lastGeneratedAt,
            pending: balance.pending,
            type: balance.type as ClubBoostType,
          })),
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
    async incrementPendingBoosts(clubId, input) {
      await prisma.$transaction(
        input.map((item) =>
          prisma.$executeRaw`
            INSERT INTO "ClubBoostBalance" ("id", "clubId", "type", "pending", "lastGeneratedAt", "createdAt", "updatedAt")
            VALUES (${buildBoostBalanceId(clubId, item.type)}, ${clubId}, ${item.type}, ${item.amount}, ${item.generatedAt}, ${item.generatedAt}, ${item.generatedAt})
            ON CONFLICT ("clubId", "type") DO UPDATE
                SET "pending" = LEAST(${item.maxPending}, "ClubBoostBalance"."pending" + EXCLUDED."pending"),
                "lastGeneratedAt" = EXCLUDED."lastGeneratedAt",
                "updatedAt" = EXCLUDED."updatedAt"
          `,
        ),
      );
    },
    async notifyBoostGenerated(input) {
      await prisma.managerInboxMessage.upsert({
        create: {
          actionLabel: input.actionLabel,
          body: input.body,
          category: 'TEAM_MORALE',
          clubId: input.clubId,
          createdAt: input.createdAt,
          fingerprint: input.fingerprint,
          generatedBy: 'FACILITY_BOOST',
          metadata: input.metadata as Prisma.InputJsonValue,
          priority: input.priority,
          source: 'Installations',
          summary: input.summary,
          title: input.title,
          updatedAt: input.createdAt,
        },
        update: {
          actionLabel: input.actionLabel,
          body: input.body,
          metadata: input.metadata as Prisma.InputJsonValue,
          priority: input.priority,
          readAt: null,
          resolvedAt: null,
          summary: input.summary,
          title: input.title,
          updatedAt: input.createdAt,
        },
        where: {
          clubId_fingerprint: {
            clubId: input.clubId,
            fingerprint: input.fingerprint,
          },
        },
      });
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

function isClubBoostType(value: string): value is ClubBoostType {
  return (BOOST_TYPES as readonly string[]).includes(value);
}

async function ensureBoostBalance(prisma: PrismaClient, clubId: string, type: ClubBoostType) {
  const now = new Date();
  await prisma.$executeRaw`
    INSERT INTO "ClubBoostBalance" ("id", "clubId", "type", "balance", "pending", "lastGeneratedAt", "createdAt", "updatedAt")
    VALUES (${buildBoostBalanceId(clubId, type)}, ${clubId}, ${type}, ${BOOST_INITIAL_BALANCE}, 0, ${now}, ${now}, ${now})
    ON CONFLICT ("clubId", "type") DO NOTHING
  `;
}

async function readBoostBalances(prisma: PrismaClient, clubId: string) {
  return prisma.$queryRaw<Array<{
    balance: number;
    lastGeneratedAt: Date | null;
    pending: number;
    type: string;
  }>>`
    SELECT "balance", "lastGeneratedAt", "pending", "type"
    FROM "ClubBoostBalance"
    WHERE "clubId" = ${clubId}
    ORDER BY "type" ASC
  `;
}

function buildBoostBalanceId(clubId: string, type: ClubBoostType) {
  return `${clubId}:boost:${type}`;
}
