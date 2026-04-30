import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import {
  confirmOtp,
  continueAsGuest,
  login,
  me,
  register,
} from './auth.controller.js';
import { authenticate } from '../../http/authenticate.js';
import { authRateLimiter } from '../../security/rate-limiters.js';

export const authRoutes = Router();

authRoutes.post('/register', authRateLimiter, asyncHandler(register));
authRoutes.post('/login', authRateLimiter, asyncHandler(login));
authRoutes.post('/otp/confirm', authRateLimiter, asyncHandler(confirmOtp));
authRoutes.post('/guest', authRateLimiter, asyncHandler(continueAsGuest));
authRoutes.get('/me', authenticate, asyncHandler(me));
