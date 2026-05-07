import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { corsOrigins, env } from '../config/env.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { clubRoutes } from '../modules/clubs/club.routes.js';
import {
  competitionRoutes,
  divisionRoutes,
  homeRoutes,
  standingRoutes,
} from '../modules/competitions/competition.routes.js';
import { facilitiesRoutes } from '../modules/facilities/facilities.routes.js';
import { financeRoutes } from '../modules/finances/finance.routes.js';
import { friendsRoutes } from '../modules/friends/friends.routes.js';
import { footballDataRoutes } from '../modules/football-data/football-data.routes.js';
import { matchSimulationRoutes } from '../modules/match-engine/match-simulation.routes.js';
import { newsRoutes } from '../modules/news/news.routes.js';
import { managerInboxRoutes } from '../modules/notifications/manager-inbox.routes.js';
import { gameAdminRoutes, seasonAdminRoutes } from '../modules/seasons/season-admin.routes.js';
import { squadRoutes } from '../modules/squad/squad.routes.js';
import { tacticsRoutes } from '../modules/tactics/tactics.routes.js';
import { trophyRoutes } from '../modules/trophies/trophy.routes.js';
import { transferMarketRoutes } from '../modules/transfers/transfer-market.routes.js';
import { apiRateLimiter } from '../security/rate-limiters.js';
import { errorHandler } from './error-handler.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      credentials: true,
      origin(origin, callback) {
        if (!origin || corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin is not allowed by CORS.'));
      },
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '32kb' }));
  app.use(apiRateLimiter);

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('combined'));
  }

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/clubs', clubRoutes);
  app.use('/api/competitions', competitionRoutes);
  app.use('/api/divisions', divisionRoutes);
  app.use('/api/facilities', facilitiesRoutes);
  app.use('/api/finances', financeRoutes);
  app.use('/api/friends', friendsRoutes);
  app.use('/api/football-data', footballDataRoutes);
  app.use('/api/game', gameAdminRoutes);
  app.use('/api/home', homeRoutes);
  app.use('/api/matches', matchSimulationRoutes);
  app.use('/api/news', newsRoutes);
  app.use('/api/notifications', managerInboxRoutes);
  app.use('/api/seasons', seasonAdminRoutes);
  app.use('/api/standings', standingRoutes);
  app.use('/api/squad', squadRoutes);
  app.use('/api/tactics', tacticsRoutes);
  app.use('/api/trophies', trophyRoutes);
  app.use('/api/transfers', transferMarketRoutes);
  app.use(errorHandler);

  return app;
}
