import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { getMyTactic, saveMyTactic } from './tactics.controller.js';

export const tacticsRoutes = Router();

tacticsRoutes.use(authenticate);
tacticsRoutes.get('/me', asyncHandler(getMyTactic));
tacticsRoutes.put('/me', asyncHandler(saveMyTactic));
