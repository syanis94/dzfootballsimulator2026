import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import {
  getMatchPressConference,
  simulateNextMatch,
  submitMatchPressConference,
} from './match-simulation.controller.js';

export const matchSimulationRoutes = Router();

matchSimulationRoutes.use(authenticate);
matchSimulationRoutes.get('/press-conference', asyncHandler(getMatchPressConference));
matchSimulationRoutes.post('/press-conference', asyncHandler(submitMatchPressConference));
matchSimulationRoutes.post('/simulate-next', asyncHandler(simulateNextMatch));
