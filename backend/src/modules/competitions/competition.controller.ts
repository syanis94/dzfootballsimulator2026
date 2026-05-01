import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createCompetitionRepository } from './competition.repository.js';
import { CompetitionService } from './competition.service.js';

const competitionService = new CompetitionService(createCompetitionRepository(prisma));

export async function getMySeason(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const mySeason = await competitionService.getMySeason(auth.userId);

  response.json(mySeason);
}

export async function getMyDivision(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const myDivision = await competitionService.getMyDivision(auth.userId);

  response.json(myDivision);
}

export async function getMyStandings(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const myStandings = await competitionService.getMyStandings(auth.userId);

  response.json(myStandings);
}

export async function getMyHome(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const myHome = await competitionService.getMyHome(auth.userId);

  response.json(myHome);
}
