import type { PrismaClient } from '@prisma/client';

import { mapPlayerAttributes } from '../squad/player-attributes.js';
import { calculatePlayerOverall } from '../squad/player-overall.js';
import { calculateTeamOverall } from '../squad/team-overall.js';
import type { Club, ClubRepository } from './club.types.js';

export function createClubRepository(prisma: PrismaClient): ClubRepository {
  return {
    async createForUser(userId, input) {
      const club = await prisma.club.create({
        data: {
          awayKitId: input.awayKitId,
          city: input.city,
          crestId: input.crestId,
          homeKitId: input.homeKitId,
          name: input.name,
          ownerId: userId,
          stadiumName: input.stadiumName,
          ultrasName: input.ultrasName,
          wilaya: input.wilaya,
        },
      });
      return mapClub(club);
    },
    async findByOwnerId(userId) {
      const club = await prisma.club.findUnique({
        include: {
          players: true,
        },
        where: {
          ownerId: userId,
        },
      });
      return club ? mapClub(club) : null;
    },
  };
}

function mapClub(club: {
  awayKitId: string;
  city: string;
  createdAt: Date;
  crestId: string;
  homeKitId: string;
  id: string;
  name: string;
  ownerId: string | null;
  players?: Array<{
    agility: number;
    crossing: number;
    decisions: number;
    dribbling: number;
    finishing: number;
    handling: number;
    heading: number;
    id: string;
    leadership: number;
    pace: number;
    passing: number;
    positioning: number;
    reflexes: number;
    setPieces: number;
    stamina: number;
    strength: number;
    tackling: number;
    technique: number;
    vision: number;
    workRate: number;
    position: ClubPlayerPosition;
  }>;
  stadiumName: string;
  ultrasName: string;
  updatedAt: Date;
  wilaya: string;
}): Club {
  const players = club.players ?? [];
  const overalls = players.map((player) =>
    calculatePlayerOverall(player.position, mapPlayerAttributes(player)),
  );

  return {
    awayKitId: club.awayKitId,
    city: club.city,
    createdAt: club.createdAt,
    crestId: club.crestId,
    homeKitId: club.homeKitId,
    id: club.id,
    name: club.name,
    ownerId: club.ownerId,
    squadAverageOverall: overalls.length > 0
      ? Math.round(overalls.reduce((sum, overall) => sum + overall, 0) / overalls.length)
      : 0,
    stadiumName: club.stadiumName,
    teamOverall: calculateTeamOverall(
      players.map((player) => ({
        attributes: mapPlayerAttributes(player),
        id: player.id,
        position: player.position,
      })),
    ),
    ultrasName: club.ultrasName,
    updatedAt: club.updatedAt,
    wilaya: club.wilaya,
  };
}

type ClubPlayerPosition =
  | 'GK'
  | 'RB'
  | 'CB'
  | 'LB'
  | 'RWB'
  | 'LWB'
  | 'DM'
  | 'CM'
  | 'AM'
  | 'RM'
  | 'LM'
  | 'RW'
  | 'LW'
  | 'ST';
