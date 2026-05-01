import { Router } from 'express';

import { prisma } from '../../database/prisma.js';
import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { toWilayaCatalogResponse } from './football-data.catalog.js';

export const footballDataRoutes = Router();

footballDataRoutes.use(authenticate);

footballDataRoutes.get('/wilayas', asyncHandler(async (_request, response) => {
  const activeSeason = await prisma.season.findFirst({
    select: {
      id: true,
    },
    where: {
      isActive: true,
    },
  });

  const wilayas = await prisma.wilaya.findMany({
    include: {
      cities: {
        orderBy: {
          name: 'asc',
        },
        select: {
          name: true,
        },
      },
      divisions: {
        orderBy: {
          groupNumber: 'asc',
        },
        select: {
          code: true,
          name: true,
        },
        where: {
          level: 'WILAYA',
          ...(activeSeason ? { seasonId: activeSeason.id } : {}),
        },
      },
      region: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      code: 'asc',
    },
  });

  response.json(toWilayaCatalogResponse(wilayas));
}));
