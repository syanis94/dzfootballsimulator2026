import type { Prisma, PrismaClient } from '@prisma/client';

import type {
  TransferMarketClubRecord,
  TransferClubKind,
  TransferMarketPlayerRecord,
  TransferMarketRepository,
  TransferMarketSector,
  TransferPreferredFoot,
  TransferPlayerPosition,
} from './transfer-market.service.js';
import { resolveCrestUrl } from '../clubs/club-assets.js';
import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';

const playerInclude = {
  club: {
    include: {
      division: {
        select: {
          id: true,
          level: true,
          regionId: true,
          sector: true,
          wilayaId: true,
        },
      },
    },
  },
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
        divisionId: club.divisionId,
        divisionLevel: club.division.level as DivisionLevelCode,
        id: club.id,
        name: club.name,
        regionId: club.regionId ?? club.division.regionId,
        season: {
          endsAt: club.division.season.endsAt,
          id: club.division.season.id,
          name: club.division.season.name,
          startsAt: club.division.season.startsAt,
        },
        sector: (club.sector ?? club.division.sector) as TransferMarketSector | null,
        transferPressure: club.transferPressure,
        wilayaId: club.wilayaId ?? club.division.wilayaId,
      };
    },
    async listMarketPlayers(club) {
      const blockingNegotiations = await prisma.transferNegotiation.findMany({
        select: {
          playerId: true,
          status: true,
        },
        where: {
          buyerClubId: club.id,
          status: {
            in: ['ACCEPTED', 'CLUB_COUNTERED', 'PLAYER_COUNTERED', 'WAITING_CLUB', 'WAITING_PLAYER'],
          },
        },
      });
      const negotiationStatusByPlayerId = new Map(
        blockingNegotiations.map((negotiation) => [
          negotiation.playerId,
          negotiation.status === 'ACCEPTED' ? 'AGREEMENT' as const : 'ACTIVE' as const,
        ]),
      );
      const acceptedPlayerIds = blockingNegotiations
        .filter((negotiation) => negotiation.status === 'ACCEPTED')
        .map((negotiation) => negotiation.playerId);
      const players = await prisma.player.findMany({
        include: playerInclude,
        orderBy: [
          { isTransferListed: 'desc' },
          { potential: 'desc' },
          { overallCurrent: 'desc' },
          { age: 'asc' },
        ],
        take: 160,
        where: {
          id: acceptedPlayerIds.length ? { notIn: acceptedPlayerIds } : undefined,
          NOT: {
            clubId: club.id,
          },
          OR: [
            { clubId: null },
            {
              AND: [
                {
                  OR: [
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
                buildMarketClubScopeWhere(club),
              ],
            },
          ],
        },
      });

      return players.map((player) => mapMarketPlayer(player, negotiationStatusByPlayerId.get(player.id) ?? null));
    },
  };
}

function mapMarketPlayer(
  player: PlayerWithRelations,
  negotiationStatus: TransferMarketPlayerRecord['negotiationStatus'] = null,
): TransferMarketPlayerRecord {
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
    clubDivisionId: player.club?.divisionId ?? player.club?.division?.id ?? null,
    clubDivisionLevel: (player.club?.division?.level ?? null) as DivisionLevelCode | null,
    clubKind: (player.club?.kind ?? null) as TransferClubKind,
    clubName: player.club?.name ?? null,
    clubRegionId: player.club?.regionId ?? player.club?.division?.regionId ?? null,
    clubSector: (player.club?.sector ?? player.club?.division?.sector ?? null) as TransferMarketSector | null,
    clubWilayaId: player.club?.wilayaId ?? player.club?.division?.wilayaId ?? null,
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
    negotiationStatus,
    overall: player.overallCurrent,
    position: player.position as TransferPlayerPosition,
    preferredFoot: player.preferredFoot as TransferPreferredFoot,
    potential: player.potential,
  };
}

function buildMarketClubScopeWhere(club: TransferMarketClubRecord): Prisma.PlayerWhereInput {
  if (isNationalMarket(club.divisionLevel)) {
    return {};
  }

  const clubFilters: Prisma.ClubWhereInput[] = [];
  if (club.divisionId) {
    clubFilters.push({ divisionId: club.divisionId });
    clubFilters.push({ division: { is: { id: club.divisionId } } });
  }
  if (club.wilayaId) {
    clubFilters.push({ wilayaId: club.wilayaId });
    clubFilters.push({ division: { is: { wilayaId: club.wilayaId } } });
  }
  if (club.regionId) {
    clubFilters.push({ regionId: club.regionId });
    clubFilters.push({ division: { is: { regionId: club.regionId } } });
  }
  if (club.sector && club.divisionLevel !== 'WILAYA') {
    clubFilters.push({ sector: club.sector });
    clubFilters.push({ division: { is: { sector: club.sector } } });
  }

  if (!clubFilters.length) {
    return {};
  }

  const allowedLevels = resolveRepositoryAllowedLevels(club.divisionLevel);
  return {
    club: {
      is: {
        AND: [
          { OR: clubFilters },
          {
            OR: [
              { division: { is: { level: { in: allowedLevels } } } },
              { division: null },
            ],
          },
        ],
      },
    },
  };
}

function resolveRepositoryAllowedLevels(level: DivisionLevelCode): DivisionLevelCode[] {
  if (level === 'WILAYA') {
    return ['WILAYA', 'REGIONAL'];
  }
  if (level === 'REGIONAL') {
    return ['WILAYA', 'REGIONAL', 'SECTOR', 'NATIONAL3'];
  }
  return ['WILAYA', 'REGIONAL', 'SECTOR', 'NATIONAL3', 'NATIONAL2', 'NATIONAL1', 'D2', 'D1'];
}

function isNationalMarket(level: DivisionLevelCode) {
  return level === 'NATIONAL2' || level === 'NATIONAL1' || level === 'D2' || level === 'D1';
}
