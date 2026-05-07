import type { Prisma, PrismaClient } from '@prisma/client';

import type {
  ClubTrophyRecord,
  RecordClubTrophyInput,
  TrophyClub,
  TrophyRepository,
  TrophyType,
} from './trophy.service.js';

export function createTrophyRepository(prisma: PrismaClient): TrophyRepository {
  return {
    async findClubByOwnerId(userId) {
      const club = await prisma.club.findFirst({
        select: {
          id: true,
          name: true,
          region: {
            select: {
              name: true,
              sector: true,
            },
          },
          sector: true,
          wilaya: true,
          wilayaGeo: {
            select: {
              name: true,
              region: {
                select: {
                  name: true,
                  sector: true,
                },
              },
              sector: true,
            },
          },
        },
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      return club ? mapTrophyClub(club) : null;
    },
    async listClubTrophies(clubId) {
      const trophies = await prisma.clubTrophy.findMany({
        include: {
          season: {
            select: {
              code: true,
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          wonAt: 'desc',
        },
        where: {
          clubId,
        },
      });

      return trophies.map(mapClubTrophyRecord);
    },
    async recordClubTrophy(input) {
      return recordClubTrophy(prisma, input);
    },
  };
}

function mapTrophyClub(club: {
  id: string;
  name: string;
  region: { name: string; sector: string } | null;
  sector: string | null;
  wilaya: string;
  wilayaGeo: {
    name: string;
    region: { name: string; sector: string } | null;
    sector: string | null;
  } | null;
}): TrophyClub {
  return {
    id: club.id,
    name: club.name,
    regionName: club.wilayaGeo?.region?.name ?? club.region?.name ?? null,
    sector: (club.wilayaGeo?.sector ?? club.sector ?? club.wilayaGeo?.region?.sector ?? club.region?.sector ?? null) as TrophyClub['sector'],
    wilayaName: club.wilayaGeo?.name ?? club.wilaya,
  };
}

export async function recordClubTrophy(
  prisma: Prisma.TransactionClient | PrismaClient,
  input: RecordClubTrophyInput,
) {
  const existing = await prisma.clubTrophy.findUnique({
    select: {
      id: true,
    },
    where: {
      clubId_seasonId_type: {
        clubId: input.clubId,
        seasonId: input.seasonId,
        type: input.type as any,
      },
    },
  });
  if (existing) {
    return false;
  }

  await prisma.clubTrophy.create({
    data: {
      clubId: input.clubId,
      seasonId: input.seasonId,
      type: input.type as any,
      wonAt: input.wonAt,
    },
  });

  return true;
}

function mapClubTrophyRecord(
  trophy: {
    id: string;
    season: {
      code: string;
      id: string;
      name: string;
    };
    type: string;
    wonAt: Date;
  },
): ClubTrophyRecord {
  return {
    id: trophy.id,
    season: trophy.season,
    type: trophy.type as TrophyType,
    wonAt: trophy.wonAt,
  };
}
