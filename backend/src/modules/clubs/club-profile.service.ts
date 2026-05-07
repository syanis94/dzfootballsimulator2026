import { AppError } from '../../http/app-error.js';

export type ClubProfileCompetitionType =
  | 'ALGERIA_CUP'
  | 'CHAMPIONSHIP'
  | 'FRIENDLY'
  | 'REGIONAL_CUP'
  | 'SECTOR_CUP'
  | 'WILAYA_CUP';

export type ClubProfileMatchEventInput = {
  clubId?: string | null;
  type: string;
};

export type ClubProfileStatsInputMatch = {
  awayClubId?: string | null;
  awayScore?: number | null;
  competitionType: ClubProfileCompetitionType | string;
  events?: ClubProfileMatchEventInput[];
  homeClubId?: string | null;
  homeScore?: number | null;
};

export type ClubProfileStats = {
  championshipMatches: number;
  cleanSheets: number;
  cupMatches: number;
  drawn: number;
  form: Array<'D' | 'N' | 'V'>;
  friendlyMatches: number;
  goalDifference: number;
  goalsAgainst: number;
  goalsFor: number;
  lost: number;
  matches: number;
  redCards: number;
  won: number;
  yellowCards: number;
};

export type ClubProfileStanding = {
  drawn: number;
  goalDifference: number;
  goalsAgainst: number;
  goalsFor: number;
  lost: number;
  played: number;
  points: number;
  position: number | null;
  won: number;
};

export type ClubProfileRecentMatch = {
  awayClubId: string | null;
  awayClubName: string;
  awayScore: number;
  competitionType: ClubProfileCompetitionType | string;
  homeClubId: string | null;
  homeClubName: string;
  homeScore: number;
  id: string;
  isHome: boolean;
  matchday: number;
  opponentName: string;
  playedAt: string | null;
  result: 'D' | 'N' | 'V';
  scoreAgainst: number;
  scoreFor: number;
};

export type ClubProfile = {
  club: {
    assets: {
      awayKit?: unknown;
      crest?: unknown;
      homeKit?: unknown;
    };
    awayKitId: string;
    awayKitUrl: string | null;
    city: string;
    crestId: string;
    crestUrl: string | null;
    divisionId: string | null;
    divisionLevel: string | null;
    divisionName: string | null;
    foundedAt: string;
    homeKitId: string;
    homeKitUrl: string | null;
    id: string;
    kind: 'BOT' | 'HUMAN';
    managerName: string | null;
    name: string;
    regionName: string | null;
    sector: 'EST' | 'NORD' | 'OUEST' | 'SUD' | null;
    squadAverageOverall: number;
    stadiumName: string;
    teamOverall: number;
    ultrasName: string;
    wilaya: string;
  };
  recentMatches: ClubProfileRecentMatch[];
  standing: ClubProfileStanding | null;
  stats: ClubProfileStats;
  trophies: {
    recent: Array<{
      detail: string;
      id: string;
      seasonName: string;
      title: string;
      type: string;
      wonAt: string;
    }>;
    totals: {
      all: number;
      championships: number;
      cups: number;
    };
  };
};

export type ClubProfileRepository = {
  findClubProfile: (clubId: string) => Promise<ClubProfile | null>;
};

export class ClubProfileService {
  constructor(private readonly repository: ClubProfileRepository) {}

  async getClubProfile(clubId: string) {
    const profile = await this.repository.findClubProfile(clubId);
    if (!profile) {
      throw new AppError('Club introuvable.', 404, 'CLUB_NOT_FOUND');
    }

    return profile;
  }
}

export function buildClubProfileStats(
  clubId: string,
  matches: ClubProfileStatsInputMatch[],
): ClubProfileStats {
  const stats: ClubProfileStats = {
    championshipMatches: 0,
    cleanSheets: 0,
    cupMatches: 0,
    drawn: 0,
    form: [],
    friendlyMatches: 0,
    goalDifference: 0,
    goalsAgainst: 0,
    goalsFor: 0,
    lost: 0,
    matches: 0,
    redCards: 0,
    won: 0,
    yellowCards: 0,
  };

  for (const match of matches) {
    const isHome = match.homeClubId === clubId;
    const isAway = match.awayClubId === clubId;
    if (!isHome && !isAway) {
      continue;
    }

    if (match.homeScore == null || match.awayScore == null) {
      continue;
    }

    const scoreFor = isHome ? match.homeScore : match.awayScore;
    const scoreAgainst = isHome ? match.awayScore : match.homeScore;
    const result = scoreFor > scoreAgainst ? 'V' : scoreFor < scoreAgainst ? 'D' : 'N';

    stats.matches += 1;
    stats.goalsFor += scoreFor;
    stats.goalsAgainst += scoreAgainst;
    stats.goalDifference += scoreFor - scoreAgainst;
    if (scoreAgainst === 0) {
      stats.cleanSheets += 1;
    }
    if (result === 'V') {
      stats.won += 1;
    } else if (result === 'D') {
      stats.lost += 1;
    } else {
      stats.drawn += 1;
    }
    stats.form.push(result);

    if (match.competitionType === 'CHAMPIONSHIP') {
      stats.championshipMatches += 1;
    } else if (match.competitionType === 'FRIENDLY') {
      stats.friendlyMatches += 1;
    } else {
      stats.cupMatches += 1;
    }

    for (const event of match.events ?? []) {
      if (event.clubId !== clubId) {
        continue;
      }
      if (event.type === 'YELLOW_CARD') {
        stats.yellowCards += 1;
      } else if (event.type === 'RED_CARD') {
        stats.redCards += 1;
      }
    }
  }

  stats.form = stats.form.slice(-5);

  return stats;
}
