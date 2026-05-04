import { PrismaClient } from '@prisma/client';

const FRIEND_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FRIEND_CODE_LENGTH = 8;

function generateFriendCode(): string {
  let code = '';
  for (let i = 0; i < FRIEND_CODE_LENGTH; i++) {
    code += FRIEND_CODE_CHARS.charAt(Math.floor(Math.random() * FRIEND_CODE_CHARS.length));
  }
  return code;
}

async function main() {
  const prisma = new PrismaClient();

  try {
    const usersWithoutCode = await prisma.user.findMany({
      select: { id: true },
      where: { friendCode: '' },
    });

    console.info(`Found ${usersWithoutCode.length} users without a friend code.`);

    const existingCodes = new Set<string>();
    const allCodes = await prisma.user.findMany({
      select: { friendCode: true },
      where: { friendCode: { not: '' } },
    });
    for (const u of allCodes) {
      existingCodes.add(u.friendCode);
    }

    let updated = 0;
    for (const user of usersWithoutCode) {
      let code: string;
      let attempts = 0;

      do {
        code = generateFriendCode();
        attempts++;
        if (attempts > 100) {
          throw new Error(`Unable to generate unique code for user ${user.id}`);
        }
      } while (existingCodes.has(code));

      existingCodes.add(code);

      await prisma.user.update({
        data: { friendCode: code },
        where: { id: user.id },
      });

      updated++;
    }

    console.info(`Updated ${updated} users with unique friend codes.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Failed to backfill friend codes:', error);
  process.exit(1);
});
