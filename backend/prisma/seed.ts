import { prisma } from '../src/database/prisma.js';
import { FootballCoreSeeder } from '../src/modules/football-data/football-core-seeder.js';
import { createPrismaFootballCoreSeedRepository } from '../src/modules/football-data/prisma-football-core-repository.js';
import { buildFootballCoreSeed } from '../src/modules/football-data/seed-plan.js';

async function main() {
  const seeder = new FootballCoreSeeder(createPrismaFootballCoreSeedRepository(prisma));
  const result = await seeder.seed(buildFootballCoreSeed('dz-core-v1'));

  console.info('Football core seed completed', result);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
