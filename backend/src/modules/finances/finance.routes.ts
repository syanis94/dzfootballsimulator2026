import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import {
  chooseSponsor,
  getMyClubFinance,
  updateMatchBonuses,
  updateTicketSettings,
} from './finance.controller.js';

export const financeRoutes = Router();

financeRoutes.use(authenticate);
financeRoutes.get('/my-club', asyncHandler(getMyClubFinance));
financeRoutes.post('/sponsor', asyncHandler(chooseSponsor));
financeRoutes.post('/match-bonuses', asyncHandler(updateMatchBonuses));
financeRoutes.post('/tickets', asyncHandler(updateTicketSettings));
