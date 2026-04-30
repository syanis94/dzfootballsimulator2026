import { PrismaClient, type Prisma } from '@prisma/client';
import { pathToFileURL } from 'node:url';

import {
  generatePlayerPool,
  type GeneratedPoolPlayer,
} from '../src/modules/squad/player-pool-generator.js';

const DEFAULT_PLAYER_POOL_COUNT = 10_000;
const RESET_CONFIRMATION_FLAG = '--confirm-reset-player-pool';

export type PlayerPoolSeedOptions = {
  count: number;
  reset: boolean;
};

export type BuildPlayerPoolSeedDataInput = {
  count: number;
  existingDisplayNames?: Iterable<string>;
  seedKey?: string;
};

export function parsePlayerPoolSeedArgs(args: string[]): PlayerPoolSeedOptions {
  const countIndex = args.indexOf('--count');
  const positionalCount = args.find((arg) => /^\d+$/.test(arg));
  const count =
    countIndex >= 0
      ? parsePositiveInteger(args[countIndex + 1], '--count')
      : positionalCount
        ? parsePositiveInteger(positionalCount, 'count')
      : DEFAULT_PLAYER_POOL_COUNT;
  const reset = args.includes('--reset');

  if (reset && !args.includes(RESET_CONFIRMATION_FLAG)) {
    throw new Error(`Destructive reset requires ${RESET_CONFIRMATION_FLAG}.`);
  }

  return {
    count,
    reset,
  };
}

export function buildPlayerPoolSeedData({
  count,
  existingDisplayNames = [],
  seedKey = 'north-africa-player-pool-seed',
}: BuildPlayerPoolSeedDataInput): Prisma.PlayerCreateManyInput[] {
  const usedDisplayNames = new Set(existingDisplayNames);
  const players: Prisma.PlayerCreateManyInput[] = [];
  let batchIndex = 0;

  while (players.length < count) {
    const remaining = count - players.length;
    const generatedPlayers = generatePlayerPool({
      count: Math.max(remaining * 2, 50),
      seedKey: `${seedKey}:${batchIndex}`,
    });

    for (const player of generatedPlayers) {
      if (players.length >= count) {
        break;
      }

      if (usedDisplayNames.has(player.displayName)) {
        continue;
      }

      usedDisplayNames.add(player.displayName);
      players.push(mapGeneratedPlayerToCreateManyInput(player));
    }

    batchIndex += 1;
    if (batchIndex > 100) {
      throw new Error('Unable to generate enough unique player display names.');
    }
  }

  return players;
}

export async function seedPlayerPool(
  client: PrismaClient,
  options: PlayerPoolSeedOptions,
): Promise<{ created: number; freePlayers: number; reset: boolean }> {
  if (options.reset) {
    await resetPlayers(client);
  }

  const existingFreePlayers = await client.player.findMany({
    select: {
      displayName: true,
    },
    where: {
      clubId: null,
    },
  });
  const missingFreePlayers = Math.max(options.count - existingFreePlayers.length, 0);

  if (missingFreePlayers > 0) {
    await client.player.createMany({
      data: buildPlayerPoolSeedData({
        count: missingFreePlayers,
        existingDisplayNames: existingFreePlayers.map((player) => player.displayName),
        seedKey: `north-africa-player-pool-seed:${existingFreePlayers.length}`,
      }),
    });
  }

  return {
    created: missingFreePlayers,
    freePlayers: existingFreePlayers.length + missingFreePlayers,
    reset: options.reset,
  };
}

async function resetPlayers(client: PrismaClient) {
  await client.$transaction(async (tx) => {
    await tx.tacticSlot.updateMany({
      data: {
        playerId: null,
      },
    });
    await tx.tacticPlayerInstruction.deleteMany({});
    await tx.playerContract.deleteMany({});
    await tx.player.deleteMany({});
  });
}

function mapGeneratedPlayerToCreateManyInput(player: GeneratedPoolPlayer): Prisma.PlayerCreateManyInput {
  return {
    age: player.age,
    agility: player.attributes.agility,
    clubId: null,
    crossing: player.attributes.crossing,
    decisions: player.attributes.decisions,
    displayName: player.displayName,
    dribbling: player.attributes.dribbling,
    fatigue: player.fatigue,
    finishing: player.attributes.finishing,
    handling: player.attributes.handling,
    heading: player.attributes.heading,
    jerseyNumber: null,
    leadership: player.attributes.leadership,
    morale: player.morale,
    pace: player.attributes.pace,
    passing: player.attributes.passing,
    personality: player.personality,
    positioning: player.attributes.positioning,
    position: player.position,
    potential: player.potential,
    preferredFoot: player.preferredFoot,
    reflexes: player.attributes.reflexes,
    setPieces: player.attributes.setPieces,
    stamina: player.attributes.stamina,
    status: player.status,
    strength: player.attributes.strength,
    tackling: player.attributes.tackling,
    technique: player.attributes.technique,
    vision: player.attributes.vision,
    workRate: player.attributes.workRate,
  };
}

function parsePositiveInteger(value: string | undefined, flagName: string) {
  const parsedValue = Number(value);
  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    throw new Error(`${flagName} must be a positive integer.`);
  }

  return parsedValue;
}

async function main() {
  const client = new PrismaClient();
  const options = parsePlayerPoolSeedArgs(process.argv.slice(2));
  try {
    const result = await seedPlayerPool(client, options);

    console.log(
      `Player pool seed complete: ${result.created} created, ${result.freePlayers} free players, reset=${result.reset}.`,
    );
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
