import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { emitFixturesUpdated } from '../../realtime/news-realtime.js';
import { createNewsRepository } from '../news/news.repository.js';
import { NewsService } from '../news/news.service.js';
import { createMatchInterviewRepository } from './match-interview.repository.js';
import { matchInterviewSubmitSchema } from './match-interview.schemas.js';
import { MatchInterviewService } from './match-interview.service.js';
import { createMatchSimulationRepository } from './match-simulation.repository.js';
import { MatchSimulationService } from './match-simulation.service.js';

const newsService = new NewsService(createNewsRepository(prisma));
const matchSimulationService = new MatchSimulationService(createMatchSimulationRepository(prisma), newsService);
const matchInterviewService = new MatchInterviewService(createMatchInterviewRepository(prisma), newsService);

export async function simulateNextMatch(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const result = await matchSimulationService.simulateNextMatch(auth.userId);
  emitFixturesUpdated({ divisionId: result.divisionId, fixtureIds: [result.fixtureId] });

  response.json(result);
}

export async function getMatchPressConference(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const conference = await matchInterviewService.getCurrentConference(auth.userId);

  response.json({ conference });
}

export async function submitMatchPressConference(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const article = await matchInterviewService.submitInterview(
    auth.userId,
    matchInterviewSubmitSchema.parse(request.body),
  );

  response.status(201).json({
    article: {
      body: article.body,
      clubId: article.clubId,
      createdAt: article.createdAt.toISOString(),
      divisionId: article.divisionId,
      id: article.id,
      managerName: article.managerName,
      payload: article.payload,
      source: article.source,
      summary: article.summary,
      title: article.title,
      type: article.type,
    },
  });
}
