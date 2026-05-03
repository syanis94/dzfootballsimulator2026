import type { Server as HttpServer } from 'node:http';

import { Server } from 'socket.io';

import { corsOrigins } from '../config/env.js';
import type { LeagueNewsArticle } from '../modules/news/news.types.js';

let realtimeServer: Server | null = null;

export function attachNewsRealtime(httpServer: HttpServer) {
  realtimeServer = new Server(httpServer, {
    cors: {
      credentials: true,
      origin: corsOrigins,
    },
  });

  realtimeServer.on('connection', (socket) => {
    const divisionId = parseDivisionId(socket.handshake.auth?.divisionId ?? socket.handshake.query?.divisionId);
    if (divisionId) {
      socket.join(buildDivisionRoom(divisionId));
    }

    socket.on('league-news:join', (payload: { divisionId?: string }) => {
      if (payload.divisionId) {
        socket.join(buildDivisionRoom(payload.divisionId));
      }
    });

    socket.on('fixtures:join', (payload: { divisionId?: string }) => {
      if (payload.divisionId) {
        socket.join(buildDivisionRoom(payload.divisionId));
      }
    });
  });

  return realtimeServer;
}

export function emitFixturesUpdated(input: { divisionId: string; fixtureIds?: string[] }) {
  realtimeServer
    ?.to(buildDivisionRoom(input.divisionId))
    .emit('fixtures:updated', {
      divisionId: input.divisionId,
      fixtureIds: input.fixtureIds ?? [],
      updatedAt: new Date().toISOString(),
    });
}

export function emitLeagueNewsArticle(article: LeagueNewsArticle) {
  realtimeServer
    ?.to(buildDivisionRoom(article.divisionId))
    .emit('league-news:new', {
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
    });
}

function buildDivisionRoom(divisionId: string) {
  return `division:${divisionId}`;
}

function parseDivisionId(value: unknown) {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0] : undefined;
  }

  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}
