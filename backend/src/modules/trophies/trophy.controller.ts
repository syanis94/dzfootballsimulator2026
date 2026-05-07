import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createTrophyRepository } from './trophy.repository.js';
import { TrophyService } from './trophy.service.js';

const trophyService = new TrophyService(createTrophyRepository(prisma));

export async function getMyClubTrophies(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const trophies = await trophyService.getMyClubTrophies(auth.userId);

  response.json({ trophies });
}
