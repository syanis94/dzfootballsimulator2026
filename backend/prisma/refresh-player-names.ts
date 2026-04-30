import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'node:url';

import { generatePlayerPool } from '../src/modules/squad/player-pool-generator.js';

const DEFAULT_NAME_REFRESH_SEED = 'north-africa-player-name-refresh-v2';
const UPDATE_CHUNK_SIZE = 100;

export type PlayerNameRefreshRecord = {
  id: string;
};

export type BuildPlayerNameRefreshUpdatesOptions = {
  seedKey?: string;
};

export type PlayerNameRefreshUpdate = {
  displayName: string;
  id: string;
};

export function buildPlayerNameRefreshUpdates(
  players: PlayerNameRefreshRecord[],
  { seedKey = DEFAULT_NAME_REFRESH_SEED }: BuildPlayerNameRefreshUpdatesOptions = {},
): PlayerNameRefreshUpdate[] {
  const generatedPlayers = generatePlayerPool({
    count: players.length,
    seedKey,
  });

  return players.map((player, index) => ({
    displayName: generatedPlayers[index]!.displayName,
    id: player.id,
  }));
}

export async function refreshPlayerNames(client: PrismaClient) {
  const players = await client.player.findMany({
    orderBy: [
      {
        createdAt: 'asc',
      },
      {
        id: 'asc',
      },
    ],
    select: {
      id: true,
    },
  });
  const updates = buildPlayerNameRefreshUpdates(players);

  for (let index = 0; index < updates.length; index += UPDATE_CHUNK_SIZE) {
    const chunk = updates.slice(index, index + UPDATE_CHUNK_SIZE);

    await client.$transaction(
      chunk.map((player) =>
        client.player.update({
          data: {
            displayName: player.displayName,
          },
          where: {
            id: player.id,
          },
        }),
      ),
    );
  }

  return {
    renamed: updates.length,
  };
}

async function main() {
  const client = new PrismaClient();
  try {
    const result = await refreshPlayerNames(client);

    console.log(`Player names refresh complete: ${result.renamed} players renamed.`);
  } finally {
    await client.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    });
}
