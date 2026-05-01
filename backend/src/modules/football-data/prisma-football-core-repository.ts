import type { PrismaClient } from '@prisma/client';

import type { FootballCoreSeedRepository } from './football-core-seeder.js';

export function createPrismaFootballCoreSeedRepository(
  prisma: PrismaClient,
): FootballCoreSeedRepository {
  return {
    async deleteBotClubProfilesNotInSlugs(slugs) {
      await prisma.botClubProfile.deleteMany({
        where: {
          slug: {
            notIn: slugs,
          },
        },
      });
    },
    async deleteCitiesNotInSlugs(slugs) {
      await prisma.city.deleteMany({
        where: {
          slug: {
            notIn: slugs,
          },
        },
      });
    },
    async upsertRegion(region) {
      await prisma.region.upsert({
        create: region,
        update: {
          name: region.name,
          sector: region.sector,
        },
        where: {
          slug: region.slug,
        },
      });
    },
    async upsertWilaya(wilaya) {
      await prisma.wilaya.upsert({
        create: {
          code: wilaya.code,
          name: wilaya.name,
          region: {
            connect: {
              name: wilaya.regionName,
            },
          },
          sector: wilaya.sector,
        },
        update: {
          name: wilaya.name,
          region: {
            connect: {
              name: wilaya.regionName,
            },
          },
          sector: wilaya.sector,
        },
        where: {
          code: wilaya.code,
        },
      });
    },
    async upsertCity(city) {
      await prisma.city.upsert({
        create: {
          name: city.name,
          slug: city.slug,
          wilaya: {
            connect: {
              code: city.wilayaCode,
            },
          },
        },
        update: {
          name: city.name,
          wilaya: {
            connect: {
              code: city.wilayaCode,
            },
          },
        },
        where: {
          slug: city.slug,
        },
      });
    },
    async upsertLeagueLevel(level) {
      await prisma.leagueLevel.upsert({
        create: {
          budgetMultiplier: level.budgetMultiplier,
          code: level.code,
          genMax: level.genMax,
          genMin: level.genMin,
          level: level.level,
          name: level.name,
          salaryMultiplier: level.salaryMultiplier,
          type: level.type,
        },
        update: {
          budgetMultiplier: level.budgetMultiplier,
          genMax: level.genMax,
          genMin: level.genMin,
          level: level.level,
          name: level.name,
          salaryMultiplier: level.salaryMultiplier,
          type: level.type,
        },
        where: {
          code: level.code,
        },
      });
    },
    async upsertSeason(season) {
      await prisma.season.upsert({
        create: season,
        update: {
          endsAt: season.endsAt,
          isActive: season.isActive,
          name: season.name,
          startsAt: season.startsAt,
        },
        where: {
          code: season.code,
        },
      });
    },
    async upsertDivisionGroup(division) {
      await prisma.division.upsert({
        create: {
          code: division.code,
          groupNumber: division.groupNumber,
          leagueLevel: {
            connect: {
              code: division.leagueLevelCode,
            },
          },
          level: division.level,
          maxClubs: division.maxClubs,
          name: division.name,
          region: division.regionName
            ? {
                connect: {
                  name: division.regionName,
                },
              }
            : undefined,
          season: {
            connect: {
              code: division.seasonCode,
            },
          },
          sector: division.sector,
          wilaya: division.wilayaCode
            ? {
                connect: {
                  code: division.wilayaCode,
                },
              }
            : undefined,
        },
        update: {
          groupNumber: division.groupNumber,
          leagueLevel: {
            connect: {
              code: division.leagueLevelCode,
            },
          },
          level: division.level,
          maxClubs: division.maxClubs,
          name: division.name,
          region: division.regionName
            ? {
                connect: {
                  name: division.regionName,
                },
              }
            : {
                disconnect: true,
              },
          sector: division.sector,
          wilaya: division.wilayaCode
            ? {
                connect: {
                  code: division.wilayaCode,
                },
              }
            : {
                disconnect: true,
              },
        },
        where: {
          code: division.code,
        },
      });
    },
    async upsertBotClubProfile(botClub) {
      const wilaya = await prisma.wilaya.findUnique({
        include: {
          region: true,
        },
        where: {
          name: botClub.wilaya,
        },
      });

      await prisma.botClubProfile.upsert({
        create: {
          city: botClub.city,
          division: {
            connect: {
              code: botClub.divisionCode,
            },
          },
          managerName: botClub.managerName,
          name: botClub.name,
          regionId: wilaya?.regionId ?? null,
          sector: wilaya?.sector ?? null,
          slug: botClub.slug,
          stadiumName: botClub.stadiumName,
          ultrasName: botClub.ultrasName,
          wilaya: botClub.wilaya,
          wilayaId: wilaya?.id ?? null,
        },
        update: {
          city: botClub.city,
          division: {
            connect: {
              code: botClub.divisionCode,
            },
          },
          managerName: botClub.managerName,
          name: botClub.name,
          regionId: wilaya?.regionId ?? null,
          sector: wilaya?.sector ?? null,
          stadiumName: botClub.stadiumName,
          ultrasName: botClub.ultrasName,
          wilaya: botClub.wilaya,
          wilayaId: wilaya?.id ?? null,
        },
        where: {
          slug: botClub.slug,
        },
      });
    },
  };
}
