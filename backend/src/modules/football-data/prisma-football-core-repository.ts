import type { PrismaClient } from '@prisma/client';

import type { FootballCoreSeedRepository } from './football-core-seeder.js';

export function createPrismaFootballCoreSeedRepository(
  prisma: PrismaClient,
): FootballCoreSeedRepository {
  return {
    async upsertBotClubProfile(botClub) {
      await prisma.botClubProfile.upsert({
        create: {
          city: botClub.city,
          division: {
            connect: {
              code: botClub.divisionCode,
            },
          },
          name: botClub.name,
          slug: botClub.slug,
          stadiumName: botClub.stadiumName,
          ultrasName: botClub.ultrasName,
          wilaya: botClub.wilaya,
        },
        update: {
          city: botClub.city,
          division: {
            connect: {
              code: botClub.divisionCode,
            },
          },
          name: botClub.name,
          stadiumName: botClub.stadiumName,
          ultrasName: botClub.ultrasName,
          wilaya: botClub.wilaya,
        },
        where: {
          slug: botClub.slug,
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
    async upsertDivision(division) {
      await prisma.division.upsert({
        create: {
          code: division.code,
          level: division.level,
          name: division.name,
          season: {
            connect: {
              code: division.seasonCode,
            },
          },
        },
        update: {
          level: division.level,
          name: division.name,
          season: {
            connect: {
              code: division.seasonCode,
            },
          },
        },
        where: {
          code: division.code,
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
    async upsertWilaya(wilaya) {
      await prisma.wilaya.upsert({
        create: wilaya,
        update: {
          name: wilaya.name,
        },
        where: {
          code: wilaya.code,
        },
      });
    },
  };
}
