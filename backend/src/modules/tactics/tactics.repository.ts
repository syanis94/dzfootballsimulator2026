import type { Prisma, PrismaClient } from '@prisma/client';

import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { resolveVisiblePlayerOverall } from '../squad/player-overall.js';
import { calculateTeamOverall } from '../squad/team-overall.js';
import { buildSlotsForFormation } from './tactics.service.js';
import type {
  SaveTacticInput,
  TacticClub,
  TacticClubPlayer,
  TacticRecord,
  TacticsRepository,
} from './tactics.types.js';

const tacticInclude = {
  club: {
    include: {
      players: true,
    },
  },
  instructions: true,
  slots: {
    include: {
      player: true,
    },
  },
} satisfies Prisma.TacticInclude;

type TacticWithRelations = Prisma.TacticGetPayload<{ include: typeof tacticInclude }>;

export function createTacticsRepository(prisma: PrismaClient): TacticsRepository {
  return {
    async findClubForManager(userId) {
      const club = await prisma.club.findFirst({
        include: {
          players: true,
        },
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      return club ? mapClub(club) : null;
    },
    async findTacticByClubId(clubId) {
      const tactic = await prisma.tactic.findUnique({
        include: tacticInclude,
        where: {
          clubId,
        },
      });

      return tactic ? mapTactic(tactic) : null;
    },
    async saveTactic(clubId, input) {
      return prisma.$transaction(async (tx) => {
        const tactic = await tx.tactic.upsert({
          create: {
            clubId,
            defensiveLine: input.defensiveLine,
            formation: input.formation,
            mentality: input.mentality,
            passingStyle: input.passingStyle,
            pressing: input.pressing,
            tempo: input.tempo,
            width: input.width,
          },
          update: {
            defensiveLine: input.defensiveLine,
            formation: input.formation,
            mentality: input.mentality,
            passingStyle: input.passingStyle,
            pressing: input.pressing,
            tempo: input.tempo,
            width: input.width,
          },
          where: {
            clubId,
          },
        });

        await tx.tacticSlot.deleteMany({ where: { tacticId: tactic.id } });
        await tx.tacticPlayerInstruction.deleteMany({ where: { tacticId: tactic.id } });

        const slots = buildSlotsForFormation(input.formation, input.slots);
        for (const slot of slots) {
          await tx.tacticSlot.create({
            data: {
              playerId: slot.playerId,
              position: slot.position,
              slotKey: slot.slotKey,
              sortOrder: slot.sortOrder,
              tacticId: tactic.id,
              x: slot.x,
              y: slot.y,
            },
          });
        }

        for (const instruction of input.instructions) {
          await tx.tacticPlayerInstruction.create({
            data: {
              marking: instruction.marking,
              passes: instruction.passes,
              playerId: instruction.playerId,
              pressing: instruction.pressing,
              runs: instruction.runs,
              shooting: instruction.shooting,
              support: instruction.support,
              tacticId: tactic.id,
            },
          });
        }

        const saved = await tx.tactic.findUniqueOrThrow({
          include: tacticInclude,
          where: {
            id: tactic.id,
          },
        });

        return mapTactic(saved);
      });
    },
  };
}

function mapClub(club: {
  id: string;
  name: string;
  players: TacticWithRelations['club']['players'];
}): TacticClub {
  const players = club.players.map(mapTacticClubPlayer);
  return {
    id: club.id,
    name: club.name,
    players,
    teamOverall: calculateTeamOverall(players.map((player) => ({
      attributes: player.attributes ?? mapPlayerAttributes(club.players.find((item) => item.id === player.id)!),
      id: player.id,
      overallCurrent: player.overall,
      position: player.position,
    }))),
  };
}

function mapTactic(tactic: TacticWithRelations): TacticRecord {
  return {
    club: mapClub(tactic.club),
    defensiveLine: tactic.defensiveLine,
    formation: tactic.formation,
    id: tactic.id,
    instructions: tactic.instructions.map((instruction) => ({
      marking: instruction.marking,
      passes: instruction.passes,
      playerId: instruction.playerId,
      pressing: instruction.pressing,
      runs: instruction.runs,
      shooting: instruction.shooting,
      support: instruction.support,
    })),
    mentality: tactic.mentality,
    passingStyle: tactic.passingStyle,
    pressing: tactic.pressing,
      slots: tactic.slots.map((slot) => ({
      player: slot.player ? mapTacticClubPlayer(slot.player) : null,
      playerId: slot.playerId,
      position: slot.position,
      slotKey: slot.slotKey,
      sortOrder: slot.sortOrder,
      x: slot.x,
      y: slot.y,
    })),
    tempo: tactic.tempo,
    width: tactic.width,
  };
}

function mapTacticClubPlayer(player: TacticWithRelations['club']['players'][number]): TacticClubPlayer {
  const attributes = mapPlayerAttributes(player);
  return {
    age: player.age,
    attributes,
    displayName: player.displayName,
    fatigue: player.fatigue,
    id: player.id,
    jerseyNumber: player.jerseyNumber,
    morale: player.morale,
    overall: resolveVisiblePlayerOverall({
      attributes,
      overallCurrent: player.overallCurrent,
      position: player.position,
    }),
    personality: player.personality,
    position: player.position,
    potential: player.potential,
    preferredFoot: player.preferredFoot,
    status: player.status,
  };
}
