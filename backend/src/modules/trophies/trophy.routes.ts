import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { getMyClubTrophies } from './trophy.controller.js';

export const trophyRoutes = Router();

trophyRoutes.use(authenticate);
trophyRoutes.get('/my-club', asyncHandler(getMyClubTrophies));
