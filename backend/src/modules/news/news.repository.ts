import { Prisma, type PrismaClient } from '@prisma/client';

import type { LeagueNewsArticle, NewsRepository } from './news.types.js';

const articleSelect = {
  body: true,
  clubId: true,
  createdAt: true,
  divisionId: true,
  id: true,
  managerName: true,
  payload: true,
  source: true,
  summary: true,
  title: true,
  type: true,
} satisfies Prisma.LeagueNewsArticleSelect;

export function createNewsRepository(prisma: PrismaClient): NewsRepository {
  return {
    async createArticle(input) {
      const article = await prisma.leagueNewsArticle.create({
        data: {
          body: input.body,
          clubId: input.clubId,
          divisionId: input.divisionId,
          managerName: input.managerName,
          payload: input.payload === undefined
            ? undefined
            : input.payload === null
              ? Prisma.JsonNull
              : (input.payload as Prisma.InputJsonValue),
          source: input.source,
          summary: input.summary,
          title: input.title,
          type: input.type,
        },
        select: articleSelect,
      });

      return mapArticle(article);
    },
    async findClubContextByOwnerId(userId) {
      const club = await prisma.club.findFirst({
        include: {
          division: {
            select: {
              id: true,
              name: true,
            },
          },
          owner: {
            select: {
              managerName: true,
            },
          },
        },
        where: {
          kind: 'HUMAN',
          ownerId: userId,
        },
      });

      if (!club?.divisionId || !club.division) {
        return null;
      }

      return {
        city: club.city,
        clubId: club.id,
        clubName: club.name,
        divisionId: club.divisionId,
        divisionName: club.division.name,
        managerName: club.owner?.managerName ?? 'Le manager',
        stadiumName: club.stadiumName,
        wilaya: club.wilaya,
      };
    },
    async listArticlesByDivisionId(divisionId) {
      const articles = await prisma.leagueNewsArticle.findMany({
        orderBy: {
          createdAt: 'desc',
        },
        select: articleSelect,
        take: 10,
        where: {
          divisionId,
        },
      });

      return articles.map(mapArticle);
    },
  };
}

type ArticleRecord = Prisma.LeagueNewsArticleGetPayload<{
  select: typeof articleSelect;
}>;

function mapArticle(article: ArticleRecord): LeagueNewsArticle {
  return {
    ...article,
    payload: article.payload && typeof article.payload === 'object' && !Array.isArray(article.payload)
      ? article.payload
      : null,
    type: article.type as LeagueNewsArticle['type'],
  };
}
