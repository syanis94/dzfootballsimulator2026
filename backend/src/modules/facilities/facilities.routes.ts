import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import {
  claimGeneratedBoost,
  getMyClubFacilities,
  upgradeFacility,
} from './facilities.controller.js';

export const facilitiesRoutes = Router();

facilitiesRoutes.use(authenticate);
facilitiesRoutes.get('/my-club', asyncHandler(getMyClubFacilities));
facilitiesRoutes.post('/boosts/claim', asyncHandler(claimGeneratedBoost));
facilitiesRoutes.post('/upgrade', asyncHandler(upgradeFacility));
