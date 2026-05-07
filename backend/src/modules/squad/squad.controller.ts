import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { AppError } from '../../http/app-error.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createSquadRepository } from './squad.repository.js';
import {
  listPlayerForTransferSchema,
  updatePlayerProfileSchema,
  updatePlayerRolesSchema,
  updatePlayerStatusSchema,
} from './squad.schemas.js';
import { SquadService } from './squad.service.js';

const squadService = new SquadService(createSquadRepository(prisma));

export async function getMySquad(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const squad = await squadService.getMySquad(auth.userId);

  response.json(squad);
}

export async function updatePlayerStatus(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { status } = updatePlayerStatusSchema.parse(request.body);
  const playerId = request.params.id;
  if (typeof playerId !== 'string' || playerId.length === 0) {
    throw new AppError('Player id is required.', 400, 'PLAYER_ID_REQUIRED');
  }

  const player = await squadService.updatePlayerStatus(auth.userId, playerId, status);

  response.json({ player });
}

export async function updatePlayerProfile(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = updatePlayerProfileSchema.parse(request.body);
  const playerId = request.params.id;
  if (typeof playerId !== 'string' || playerId.length === 0) {
    throw new AppError('Player id is required.', 400, 'PLAYER_ID_REQUIRED');
  }

  const player = await squadService.updatePlayerProfile(auth.userId, playerId, input);

  response.json({ player });
}

export async function listPlayerForTransfer(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = listPlayerForTransferSchema.parse(request.body);
  const playerId = request.params.id;
  if (typeof playerId !== 'string' || playerId.length === 0) {
    throw new AppError('Player id is required.', 400, 'PLAYER_ID_REQUIRED');
  }

  const player = await squadService.listPlayerForTransfer(auth.userId, playerId, input);

  response.json({ player });
}

export async function releasePlayerFromClub(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const playerId = request.params.id;
  if (typeof playerId !== 'string' || playerId.length === 0) {
    throw new AppError('Player id is required.', 400, 'PLAYER_ID_REQUIRED');
  }

  const result = await squadService.releasePlayerFromClub(auth.userId, playerId);

  response.json(result);
}

export async function getMyPlayerRoles(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const roles = await squadService.getMyRoles(auth.userId);

  response.json({ roles });
}

export async function updateMyPlayerRoles(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = updatePlayerRolesSchema.parse(request.body);
  const roles = await squadService.updateMyRoles(auth.userId, input);

  response.json({ roles });
}
