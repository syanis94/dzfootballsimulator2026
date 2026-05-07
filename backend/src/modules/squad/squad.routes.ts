import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import {
  getMyPlayerRoles,
  getMySquad,
  listPlayerForTransfer,
  releasePlayerFromClub,
  updateMyPlayerRoles,
  updatePlayerProfile,
  updatePlayerStatus,
} from './squad.controller.js';

export const squadRoutes = Router();

squadRoutes.use(authenticate);
squadRoutes.get('/me', asyncHandler(getMySquad));
squadRoutes.get('/roles/me', asyncHandler(getMyPlayerRoles));
squadRoutes.put('/roles/me', asyncHandler(updateMyPlayerRoles));
squadRoutes.patch('/players/:id', asyncHandler(updatePlayerProfile));
squadRoutes.patch('/players/:id/status', asyncHandler(updatePlayerStatus));
squadRoutes.post('/players/:id/transfer-listing', asyncHandler(listPlayerForTransfer));
squadRoutes.post('/players/:id/release', asyncHandler(releasePlayerFromClub));
