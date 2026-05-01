import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { getMyDivisionNews, submitElHeddafInterview } from './news.controller.js';

export const newsRoutes = Router();

newsRoutes.use(authenticate);
newsRoutes.get('/my-division', asyncHandler(getMyDivisionNews));
newsRoutes.post('/el-heddaf-interview', asyncHandler(submitElHeddafInterview));
