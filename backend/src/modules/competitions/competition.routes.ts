import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { getMySeason } from './competition.controller.js';

export const competitionRoutes = Router();

competitionRoutes.use(authenticate);
competitionRoutes.get('/my-season', asyncHandler(getMySeason));
