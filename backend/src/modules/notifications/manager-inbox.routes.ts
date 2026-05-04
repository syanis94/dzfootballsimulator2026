import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import {
  getMyManagerInbox,
  markMyManagerInboxRead,
  purgeMyManagerInbox,
  respondToMyManagerInboxMessage,
} from './manager-inbox.controller.js';

export const managerInboxRoutes = Router();

managerInboxRoutes.use(authenticate);
managerInboxRoutes.get('/manager-inbox', asyncHandler(getMyManagerInbox));
managerInboxRoutes.post('/manager-inbox/read', asyncHandler(markMyManagerInboxRead));
managerInboxRoutes.post('/manager-inbox/respond', asyncHandler(respondToMyManagerInboxMessage));
managerInboxRoutes.post('/manager-inbox/purge', asyncHandler(purgeMyManagerInbox));
