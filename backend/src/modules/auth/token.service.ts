import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';

import { env } from '../../config/env.js';
import type { AuthTokenService } from './auth.types.js';
import type { UserType } from './auth.types.js';

export type AccessTokenPayload = {
  sub: string;
  userType: UserType;
};

export const jwtTokenService: AuthTokenService = {
  async sign(payload) {
    return jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
      issuer: 'football-simulator-dz-api',
    });
  },
};

export function verifyAccessToken(token: string): AccessTokenPayload {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    issuer: 'football-simulator-dz-api',
  });

  if (!isAccessTokenPayload(payload)) {
    throw new Error('Invalid access token payload.');
  }

  return payload;
}

function isAccessTokenPayload(payload: unknown): payload is AccessTokenPayload {
  if (!payload || typeof payload !== 'object') {
    return false;
  }

  const candidate = payload as Partial<AccessTokenPayload>;
  return (
    typeof candidate.sub === 'string' &&
    (candidate.userType === 'REGISTERED' || candidate.userType === 'GUEST')
  );
}
