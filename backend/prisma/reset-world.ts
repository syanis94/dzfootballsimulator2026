import { prisma } from '../src/database/prisma.js';
import { resetLocalWorld } from '../src/modules/football-data/reset-local-world.js';

async function resetWorld() {
  return resetLocalWorld(prisma);
}

resetWorld()
  .then((result) => {
    console.info('DZ Football world reset completed', result);
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
