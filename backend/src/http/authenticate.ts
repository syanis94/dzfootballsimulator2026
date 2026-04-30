import type { RequestHandler } from 'express';

import { verifyAccessToken } from '../modules/auth/token.service.js';
import { AppError } from './app-error.js';

export const authenticate: RequestHandler = (request, _response, next) => {
  const header = request.header('authorization');
  const token = parseBearerToken(header);

  if (!token) {
    next(new AppError('Authentication is required.', 401, 'AUTH_REQUIRED'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    request.auth = {
      userId: payload.sub,
      userType: payload.userType,
    };
    next();
  } catch {
    next(new AppError('Session is invalid or expired.', 401, 'AUTH_INVALID'));
  }
};

function parseBearerToken(header: string | undefined) {
  if (!header?.startsWith('Bearer ')) {
    return null;
  }

  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}
