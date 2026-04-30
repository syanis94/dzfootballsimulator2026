import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createCompetitionRepository } from './competition.repository.js';
import { CompetitionService } from './competition.service.js';

const competitionService = new CompetitionService(createCompetitionRepository(prisma));

export async function getMySeason(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const mySeason = await competitionService.getMySeason(auth.userId);

  response.json(mySeason);
}
