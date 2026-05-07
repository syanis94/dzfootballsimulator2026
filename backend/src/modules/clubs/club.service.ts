import { AppError } from '../../http/app-error.js';
import { resolveClubAssets } from './club-assets.js';
import type { Club, ClubRepository, CreateClubInput, PublicClub, UpdateClubInput } from './club.types.js';

export class ClubService {
  constructor(private readonly repository: ClubRepository) {}

  async getMyClub(userId: string): Promise<PublicClub | null> {
    const club = await this.repository.findByOwnerId(userId);
    return club ? toPublicClub(club) : null;
  }

  async createMyClub(userId: string, input: CreateClubInput): Promise<PublicClub> {
    const existingClub = await this.repository.findByOwnerId(userId);
    if (existingClub) {
      throw new AppError('A club already exists for this manager.', 409, 'CLUB_ALREADY_EXISTS');
    }

    const club = await this.repository.createForUser(userId, normalizeClubInput(input));
    return toPublicClub(club);
  }

  async updateMyClub(userId: string, input: UpdateClubInput): Promise<PublicClub> {
    const club = await this.repository.updateForOwnerId(userId, normalizeClubUpdateInput(input));
    if (!club) {
      throw new AppError('Club introuvable pour ce manager.', 404, 'CLUB_NOT_FOUND');
    }

    return toPublicClub(club);
  }
}

function normalizeClubInput(input: CreateClubInput): CreateClubInput {
  return {
    awayKitId: input.awayKitId.trim(),
    city: input.city.trim(),
    crestId: input.crestId.trim(),
    homeKitId: input.homeKitId.trim(),
    name: input.name.trim(),
    stadiumName: input.stadiumName.trim(),
    ultrasName: input.ultrasName.trim(),
    wilaya: input.wilaya.trim(),
  };
}

function normalizeClubUpdateInput(input: UpdateClubInput): UpdateClubInput {
  return {
    awayKitId: input.awayKitId.trim(),
    crestId: input.crestId.trim(),
    homeKitId: input.homeKitId.trim(),
    name: input.name.trim(),
    stadiumName: input.stadiumName.trim(),
    ultrasName: input.ultrasName.trim(),
  };
}

function toPublicClub(club: Club): PublicClub {
  const assets = resolveClubAssets(club);

  return {
    assets,
    awayKitId: club.awayKitId,
    awayKitUrl: assets.awayKit?.url ?? null,
    city: club.city,
    crestId: club.crestId,
    crestUrl: assets.crest?.url ?? null,
    divisionId: club.divisionId,
    divisionName: club.divisionName ?? null,
    economySummary: club.economySummary,
    foundedAt: club.createdAt.toISOString(),
    homeKitId: club.homeKitId,
    homeKitUrl: assets.homeKit?.url ?? null,
    id: club.id,
    kind: club.kind,
    name: club.name,
    needsInterview: club.needsInterview,
    previousBotName: club.previousBotName,
    regionName: club.regionName,
    sector: club.sector,
    squadAverageOverall: club.squadAverageOverall,
    stadiumName: club.stadiumName,
    teamOverall: club.teamOverall,
    ultrasName: club.ultrasName,
    wilaya: club.wilaya,
  };
}
