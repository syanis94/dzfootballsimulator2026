import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { createMyClub, getMyClub } from './club.controller.js';

export const clubRoutes = Router();

clubRoutes.use(authenticate);
clubRoutes.get('/me', asyncHandler(getMyClub));
clubRoutes.post('/', asyncHandler(createMyClub));
clubRoutes.post('/create', asyncHandler(createMyClub));
