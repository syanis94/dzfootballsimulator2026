import { prisma } from '../src/database/prisma.js';
import { FACILITY_TYPES } from '../src/modules/facilities/facilities-engine.js';

async function main() {
  const result = await prisma.$transaction(async (tx) => {
    const clubs = await tx.club.findMany({
      orderBy: {
        createdAt: 'asc',
      },
      select: {
        id: true,
      },
    });
    let createdFacilities = 0;

    for (const club of clubs) {
      const created = await tx.clubFacility.createMany({
        data: FACILITY_TYPES.map((type) => ({
          clubId: club.id,
          level: 1,
          type,
        })),
        skipDuplicates: true,
      });
      createdFacilities += created.count;
    }

    return {
      clubs: clubs.length,
      createdFacilities,
    };
  }, {
    timeout: 60_000,
  });

  console.info('Facilities bootstrap completed', result);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
