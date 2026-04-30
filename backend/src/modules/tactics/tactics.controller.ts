import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { saveTacticSchema } from './tactics.schemas.js';
import { createTacticsRepository } from './tactics.repository.js';
import { TacticsService } from './tactics.service.js';

const tacticsService = new TacticsService(createTacticsRepository(prisma));

export async function getMyTactic(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const tactic = await tacticsService.getMyTactic(auth.userId);

  response.json({ tactic });
}

export async function saveMyTactic(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const tactic = await tacticsService.saveMyTactic(auth.userId, saveTacticSchema.parse(request.body));

  response.json({ tactic });
}
