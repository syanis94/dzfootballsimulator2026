import { rateLimit } from 'express-rate-limit';

export const apiRateLimiter = rateLimit({
  legacyHeaders: false,
  limit: 300,
  standardHeaders: true,
  windowMs: 15 * 60 * 1000,
});

export const authRateLimiter = rateLimit({
  legacyHeaders: false,
  limit: 20,
  message: {
    code: 'RATE_LIMITED',
    message: 'Too many authentication attempts. Try again later.',
  },
  standardHeaders: true,
  windowMs: 15 * 60 * 1000,
});
