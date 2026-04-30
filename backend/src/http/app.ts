import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { corsOrigins, env } from '../config/env.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { clubRoutes } from '../modules/clubs/club.routes.js';
import { competitionRoutes } from '../modules/competitions/competition.routes.js';
import { squadRoutes } from '../modules/squad/squad.routes.js';
import { tacticsRoutes } from '../modules/tactics/tactics.routes.js';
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
  app.use('/api/squad', squadRoutes);
  app.use('/api/tactics', tacticsRoutes);
  app.use(errorHandler);

  return app;
}
