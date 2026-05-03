import type { RequestHandler } from 'express';
import { Router } from 'express';

import { env } from '../../config/env.js';
import { prisma } from '../../database/prisma.js';
import { AppError } from '../../http/app-error.js';
import { asyncHandler } from '../../http/async-handler.js';
import { resetLocalWorld } from '../football-data/reset-local-world.js';
import { rolloverSeasons, simulateScheduledDay } from './season-admin.service.js';

export const gameAdminRoutes = Router();
export const seasonAdminRoutes = Router();

const requireLocalAdmin: RequestHandler = (request, _response, next) => {
  if (env.NODE_ENV === 'production') {
    next(new AppError('This endpoint is disabled in production.', 404, 'ADMIN_ROUTE_DISABLED'));
    return;
  }

  if (env.NODE_ENV !== 'test' && request.header('x-local-admin') !== 'dz-football-2026') {
    next(new AppError('Local admin header is required.', 403, 'ADMIN_HEADER_REQUIRED'));
    return;
  }

  next();
};

gameAdminRoutes.use(requireLocalAdmin);
gameAdminRoutes.post(
  '/reset-local',
  asyncHandler(async (_request, response) => {
    const result = await resetLocalWorld(prisma);
    response.json({ result });
  }),
);

seasonAdminRoutes.use(requireLocalAdmin);
seasonAdminRoutes.post(
  '/simulate-day',
  asyncHandler(async (request, response) => {
    const now = typeof request.body?.now === 'string' ? new Date(request.body.now) : new Date();
    const result = await simulateScheduledDay(prisma, now);
    response.json(result);
  }),
);
seasonAdminRoutes.post(
  '/rollover',
  asyncHandler(async (request, response) => {
    const now = typeof request.body?.now === 'string' ? new Date(request.body.now) : new Date();
    const result = await rolloverSeasons(prisma, now);
    response.json(result);
  }),
);
