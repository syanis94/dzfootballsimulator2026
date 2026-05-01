import type { PrismaClient } from '@prisma/client';

import { FootballCoreSeeder } from './football-core-seeder.js';
import { createPrismaFootballCoreSeedRepository } from './prisma-football-core-repository.js';
import { buildFootballCoreSeed } from './seed-plan.js';

export async function resetLocalWorld(prisma: PrismaClient) {
  await prisma.$transaction(async (tx) => {
    await tx.tacticPlayerInstruction.deleteMany();
    await tx.tacticSlot.deleteMany();
    await tx.tactic.deleteMany();
    await tx.clubPlayerRoles.deleteMany();
    await tx.playerContract.deleteMany();
    await tx.player.deleteMany();
    await tx.matchEvent.deleteMany();
    await tx.match.deleteMany();
    await tx.fixture.deleteMany();
    await tx.standing.deleteMany();
    await tx.botClubProfile.deleteMany();
    await tx.club.deleteMany();
    await tx.otpCode.deleteMany();
    await tx.user.deleteMany();
    await tx.division.deleteMany();
    await tx.season.deleteMany();
    await tx.city.deleteMany();
    await tx.wilaya.deleteMany();
    await tx.region.deleteMany();
    await tx.leagueLevel.deleteMany();
  });

  const seeder = new FootballCoreSeeder(createPrismaFootballCoreSeedRepository(prisma));
  return seeder.seed(buildFootballCoreSeed('dz-core-v2'));
}
