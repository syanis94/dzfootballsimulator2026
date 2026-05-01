import { AppError } from '../../http/app-error.js';
import type { CompetitionRepository, MySeason } from './competition.types.js';

export class CompetitionService {
  constructor(private readonly repository: CompetitionRepository) {}

  async getMySeason(userId: string): Promise<MySeason> {
    const season = await this.repository.ensureMySeason(userId);
    if (!season) {
      throw new AppError('No club was found for this manager.', 404, 'CLUB_NOT_FOUND');
    }

    return season;
  }

  async getMyDivision(userId: string) {
    const season = await this.getMySeason(userId);

    return {
      currentMatchday: season.currentMatchday,
      division: season.division,
      region: season.division.regionName,
      rules: buildPromotionRules(season.division.level),
      season: season.season,
      sector: season.division.sector,
      wilaya: season.division.wilayaName,
    };
  }

  async getMyStandings(userId: string) {
    const season = await this.getMySeason(userId);

    return {
      division: season.division,
      season: season.season,
      standings: season.standings,
    };
  }

  async getMyHome(userId: string) {
    const season = await this.getMySeason(userId);

    return {
      currentMatchday: season.currentMatchday,
      division: season.division,
      miniRanking: season.standings.slice(0, 14),
      nextMatch: season.nextMatch,
      scheduledMatches: season.scheduledMatches,
      season: season.season,
      standings: season.standings,
    };
  }
}

function buildPromotionRules(level: MySeason['division']['level']) {
  const hasPromotion = level !== 'NATIONAL1' && level !== 'D1';
  const hasRelegation = level !== 'WILAYA';

  return {
    promotionPlaces: hasPromotion ? 3 : 0,
    relegationPlaces: hasRelegation ? 3 : 0,
    text: [
      hasPromotion ? 'Les 3 premiers montent.' : 'Aucune montée à ce niveau.',
      hasRelegation ? 'Les 3 derniers descendent.' : 'Aucune relégation en Ligue Wilaya.',
    ].join(' '),
  };
}
