import type { Prisma, PrismaClient } from '@prisma/client';

import type {
  TransferClubKind,
  TransferMarketPlayerRecord,
  TransferMarketRepository,
  TransferPreferredFoot,
  TransferPlayerPosition,
} from './transfer-market.service.js';
import { resolveCrestUrl } from '../clubs/club-assets.js';
import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';

const playerInclude = {
  club: true,
  contract: true,
} satisfies Prisma.PlayerInclude;

type PlayerWithRelations = Prisma.PlayerGetPayload<{
  include: typeof playerInclude;
}>;

export function createTransferMarketRepository(prisma: PrismaClient): TransferMarketRepository {
  return {
    async findClubByOwnerId(userId) {
      const club = await prisma.club.findFirst({
        include: {
          division: {
            include: {
              season: true,
            },
          },
        },
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      if (!club || !club.division?.season) {
        return null;
      }

      return {
        budgetMinor: club.budgetMinor,
        divisionLevel: club.division.level as DivisionLevelCode,
        id: club.id,
        name: club.name,
        season: {
          endsAt: club.division.season.endsAt,
          id: club.division.season.id,
          name: club.division.season.name,
          startsAt: club.division.season.startsAt,
        },
        transferPressure: club.transferPressure,
      };
    },
    async listMarketPlayers(clubId) {
      const players = await prisma.player.findMany({
        include: playerInclude,
        orderBy: [
          { potential: 'desc' },
          { overallCurrent: 'desc' },
          { age: 'asc' },
        ],
        take: 80,
        where: {
          NOT: {
            clubId,
          },
          OR: [
            { clubId: null },
            {
              club: {
                is: {
                  kind: 'BOT',
                },
              },
            },
            { isTransferListed: true },
          ],
        },
      });

      return players.map(mapMarketPlayer);
    },
  };
}

function mapMarketPlayer(player: PlayerWithRelations): TransferMarketPlayerRecord {
  return {
    attributes: {
      agility: player.agility,
      crossing: player.crossing,
      decisions: player.decisions,
      dribbling: player.dribbling,
      finishing: player.finishing,
      handling: player.handling,
      heading: player.heading,
      leadership: player.leadership,
      pace: player.pace,
      passing: player.passing,
      positioning: player.positioning,
      reflexes: player.reflexes,
      setPieces: player.setPieces,
      stamina: player.stamina,
      strength: player.strength,
      tackling: player.tackling,
      technique: player.technique,
      vision: player.vision,
      workRate: player.workRate,
    },
    age: player.age,
    clubId: player.clubId,
    clubCrestUrl: resolveCrestUrl(player.club?.crestId),
    clubKind: (player.club?.kind ?? null) as TransferClubKind,
    clubName: player.club?.name ?? null,
    contract: player.contract
      ? {
          expiresAt: player.contract.expiresAt,
          releaseClauseMinor: player.contract.releaseClauseMinor,
          salaryMinor: player.contract.salaryMinor,
          valueMinor: player.contract.valueMinor,
        }
      : null,
    displayName: player.displayName,
    id: player.id,
    askingPriceMinor: player.askingPriceMinor,
    isTransferListed: player.isTransferListed,
    overall: player.overallCurrent,
    position: player.position as TransferPlayerPosition,
    preferredFoot: player.preferredFoot as TransferPreferredFoot,
    potential: player.potential,
  };
}
