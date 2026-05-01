import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createNewsRepository } from './news.repository.js';
import { elHeddafInterviewSchema } from './news.schemas.js';
import { NewsService } from './news.service.js';

const newsService = new NewsService(createNewsRepository(prisma));

export async function submitElHeddafInterview(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const article = await newsService.submitElHeddafInterview(
    auth.userId,
    elHeddafInterviewSchema.parse(request.body),
  );

  response.status(201).json({ article: toPublicArticle(article) });
}

export async function getMyDivisionNews(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const articles = await newsService.listMyDivisionNews(auth.userId);

  response.json({ articles: articles.map(toPublicArticle) });
}

function toPublicArticle(article: Awaited<ReturnType<NewsService['listMyDivisionNews']>>[number]) {
  return {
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
  };
}
