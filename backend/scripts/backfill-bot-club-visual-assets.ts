import { prisma } from '../src/database/prisma.js';
import { buildStableClubAssetIds } from '../src/modules/clubs/club-assets.js';

async function main() {
  const botClubs = await prisma.club.findMany({
    orderBy: [
      { wilaya: 'asc' },
      { city: 'asc' },
      { name: 'asc' },
      { id: 'asc' },
    ],
    select: {
      city: true,
      id: true,
      name: true,
      wilaya: true,
    },
    where: {
      kind: 'BOT',
    },
  });

  for (const [index, club] of botClubs.entries()) {
    await prisma.club.update({
      data: buildStableClubAssetIds(`${club.wilaya}:${club.city}:${club.name}`, index),
      where: {
        id: club.id,
      },
    });
  }

  console.log(`Backfill terminé: ${botClubs.length} clubs bots diversifiés.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
