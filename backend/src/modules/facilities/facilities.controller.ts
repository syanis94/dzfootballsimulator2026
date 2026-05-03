import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createFacilitiesRepository } from './facilities.repository.js';
import { claimGeneratedBoostSchema, upgradeFacilitySchema } from './facilities.schemas.js';
import { FacilitiesService } from './facilities.service.js';

const facilitiesService = new FacilitiesService(createFacilitiesRepository(prisma));

export async function getMyClubFacilities(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const facilities = await facilitiesService.getMyClubFacilities(auth.userId);

  response.json({ facilities });
}

export async function upgradeFacility(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = upgradeFacilitySchema.parse(request.body);
  const facilities = await facilitiesService.upgradeFacility(auth.userId, input.type);

  response.json({ facilities });
}

export async function claimGeneratedBoost(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = claimGeneratedBoostSchema.parse(request.body);
  const facilities = await facilitiesService.claimGeneratedBoost(auth.userId, input.type);

  response.json({ facilities });
}
