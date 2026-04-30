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
}
