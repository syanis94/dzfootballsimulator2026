import type { Request } from 'express';

import type { UserType } from '../modules/auth/auth.types.js';
import { AppError } from './app-error.js';

export type AuthContext = {
  userId: string;
  userType: UserType;
};

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export function requireAuthContext(request: Request): AuthContext {
  if (!request.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTH_REQUIRED');
  }

  return request.auth;
}
