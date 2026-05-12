import { PrismaClient, type TransferNegotiationStatus } from '@prisma/client';

const prisma = new PrismaClient();

const resetStatuses: TransferNegotiationStatus[] = [
  'ACCEPTED',
  'CLUB_COUNTERED',
  'PLAYER_COUNTERED',
  'WAITING_CLUB',
  'WAITING_PLAYER',
];

async function main() {
  const before = await prisma.transferNegotiation.groupBy({
    _count: {
      _all: true,
    },
    by: ['status'],
  });
  const deleted = await prisma.transferNegotiation.deleteMany({
    where: {
      status: {
        in: resetStatuses,
      },
    },
  });
  const after = await prisma.transferNegotiation.groupBy({
    _count: {
      _all: true,
    },
    by: ['status'],
  });

  console.log('Négociations avant reset:', formatCounts(before));
  console.log(`Négociations supprimées: ${deleted.count}`);
  console.log('Négociations restantes:', formatCounts(after));
}

function formatCounts(rows: Array<{ _count: { _all: number }; status: TransferNegotiationStatus }>) {
  if (!rows.length) return 'aucune';
  return rows
    .slice()
    .sort((left, right) => left.status.localeCompare(right.status))
    .map((row) => `${row.status}=${row._count._all}`)
    .join(', ');
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    process.exitCode = 1;
  });
