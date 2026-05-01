import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { simulateNextMatch } from './match-simulation.controller.js';

export const matchSimulationRoutes = Router();

matchSimulationRoutes.use(authenticate);
matchSimulationRoutes.post('/simulate-next', asyncHandler(simulateNextMatch));
