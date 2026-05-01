import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  NewsService,
  buildElHeddafArticle,
  buildManagerTakeoverArticle,
} from '../src/modules/news/news.service.js';
import type { NewsRepository } from '../src/modules/news/news.types.js';

const clubContext = {
  city: 'Akbou',
  clubId: 'club-1',
  clubName: 'JS Akbou',
  divisionId: 'division-1',
  divisionName: 'Ligue Wilaya Béjaïa — Groupe 1',
  managerName: 'Manager DZ',
  stadiumName: 'Stade Akbou',
  wilaya: 'Béjaïa',
};

const interview = {
  ambition: 'Nous voulons jouer la montée avec beaucoup de respect.',
  identity: 'Un club populaire, discipliné, qui représente la ville.',
  playStyle: 'Presser haut, garder le ballon et attaquer vite.',
  promise: 'Le public verra une équipe courageuse.',
  supporters: 'Ils seront notre douzième homme toute la saison.',
};

describe('NewsService', () => {
  it('builds an El Heddaf article from open interview answers', () => {
    const article = buildElHeddafArticle(clubContext, interview);

    assert.match(article.title, /JS Akbou/);
    assert.match(article.summary, /El Heddaf/);
    assert.match(article.body, /Manager DZ/);
    assert.match(article.body, /Presser haut/);
    assert.match(article.body, /Ligue Wilaya Béjaïa/);
  });

  it('stores interview articles in the manager division feed', async () => {
    const calls: string[] = [];
    const repository: NewsRepository = {
      async createArticle(input) {
        calls.push(`create:${input.divisionId}:${input.source}`);
        return {
          ...input,
          createdAt: new Date('2026-05-01T09:30:00.000Z'),
          id: 'article-1',
          payload: input.payload ?? null,
        };
      },
      async findClubContextByOwnerId(userId) {
        calls.push(`context:${userId}`);
        return clubContext;
      },
      async listArticlesByDivisionId(divisionId) {
        calls.push(`list:${divisionId}`);
        return [];
      },
    };

    const article = await new NewsService(repository).submitElHeddafInterview('user-1', interview);

    assert.equal(article.source, 'El Heddaf');
    assert.equal(article.type, 'INTERVIEW_MANAGER');
    assert.equal(article.divisionId, 'division-1');
    assert.equal(calls.includes('context:user-1'), true);
    assert.equal(calls.includes('create:division-1:El Heddaf'), true);
  });

  it('builds a manager takeover article with the previous bot name and new club name', async () => {
    const article = buildManagerTakeoverArticle(clubContext, 'USM Akbou', 'JS Akbou');

    assert.match(article.title, /USM Akbou/);
    assert.match(article.title, /JS Akbou/);
    assert.match(article.body, /Manager DZ/);

    const repository: NewsRepository = {
      async createArticle(input) {
        return {
          ...input,
          createdAt: new Date('2026-05-01T09:30:00.000Z'),
          id: 'article-2',
          payload: input.payload ?? null,
        };
      },
      async findClubContextByOwnerId() {
        return clubContext;
      },
      async listArticlesByDivisionId() {
        return [];
      },
    };

    const stored = await new NewsService(repository).publishManagerTakeover('user-1', 'USM Akbou', 'JS Akbou');

    assert.equal(stored.type, 'MANAGER_TAKEOVER');
    assert.deepEqual(stored.payload, {
      newClubName: 'JS Akbou',
      previousClubName: 'USM Akbou',
    });
  });
});
