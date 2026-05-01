import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createNewsRepository } from '../news/news.repository.js';
import { NewsService } from '../news/news.service.js';
import { createMatchSimulationRepository } from './match-simulation.repository.js';
import { MatchSimulationService } from './match-simulation.service.js';

const newsService = new NewsService(createNewsRepository(prisma));
const matchSimulationService = new MatchSimulationService(createMatchSimulationRepository(prisma), newsService);

export async function simulateNextMatch(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const result = await matchSimulationService.simulateNextMatch(auth.userId);

  response.json(result);
}
