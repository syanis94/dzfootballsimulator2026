import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createCompetitionRepository } from '../competitions/competition.repository.js';
import { CompetitionService } from '../competitions/competition.service.js';
import { createNewsRepository } from '../news/news.repository.js';
import { NewsService } from '../news/news.service.js';
import { createSquadRepository } from '../squad/squad.repository.js';
import { SquadService } from '../squad/squad.service.js';
import { createClubProfileRepository } from './club-profile.repository.js';
import { ClubProfileService } from './club-profile.service.js';
import { createClubRepository } from './club.repository.js';
import { createClubSchema, updateClubSchema } from './club.schemas.js';
import { ClubService } from './club.service.js';

const clubService = new ClubService(createClubRepository(prisma));
const clubProfileService = new ClubProfileService(createClubProfileRepository(prisma));
const competitionService = new CompetitionService(createCompetitionRepository(prisma));
const newsService = new NewsService(createNewsRepository(prisma));
const squadService = new SquadService(createSquadRepository(prisma));

export async function getMyClub(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const club = await clubService.getMyClub(auth.userId);

  response.json({ club });
}

export async function getClubProfile(request: Request, response: Response) {
  const clubIdParam = request.params.clubId;
  const clubId = Array.isArray(clubIdParam) ? clubIdParam[0] : clubIdParam;
  const profile = await clubProfileService.getClubProfile(clubId);

  response.json({ profile });
}

export async function createMyClub(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const createdClub = await clubService.createMyClub(auth.userId, createClubSchema.parse(request.body));
  await competitionService.getMySeason(auth.userId);
  await squadService.ensureMySquad(auth.userId);
  if (createdClub.previousBotName) {
    await newsService.publishManagerTakeover(auth.userId, createdClub.previousBotName, createdClub.name);
  }
  const club = await clubService.getMyClub(auth.userId);

  response.status(201).json({ club });
}

export async function updateMyClub(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const club = await clubService.updateMyClub(auth.userId, updateClubSchema.parse(request.body));

  response.json({ club });
}
