import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { getMyDivision, getMyHome, getMySeason, getMyStandings } from './competition.controller.js';

export const competitionRoutes = Router();
export const divisionRoutes = Router();
export const homeRoutes = Router();
export const standingRoutes = Router();

competitionRoutes.use(authenticate);
competitionRoutes.get('/my-season', asyncHandler(getMySeason));

divisionRoutes.use(authenticate);
divisionRoutes.get('/me', asyncHandler(getMyDivision));

homeRoutes.use(authenticate);
homeRoutes.get('/me', asyncHandler(getMyHome));

standingRoutes.use(authenticate);
standingRoutes.get('/me', asyncHandler(getMyStandings));
