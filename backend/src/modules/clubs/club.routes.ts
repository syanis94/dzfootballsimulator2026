import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { createMyClub, getMyClub, updateMyClub } from './club.controller.js';

export const clubRoutes = Router();

clubRoutes.use(authenticate);
clubRoutes.get('/me', asyncHandler(getMyClub));
clubRoutes.patch('/me', asyncHandler(updateMyClub));
clubRoutes.post('/', asyncHandler(createMyClub));
clubRoutes.post('/create', asyncHandler(createMyClub));
