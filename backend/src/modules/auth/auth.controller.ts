import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { AuthService } from './auth.service.js';
import {
  confirmOtpSchema,
  guestSchema,
  loginSchema,
  registerSchema,
} from './auth.schemas.js';
import { authMailer } from './mailer.js';
import { passwordHasher } from './password-hasher.js';
import {
  createAuthOtpRepository,
  createAuthUserRepository,
} from './auth.repository.js';
import { jwtTokenService } from './token.service.js';

const authService = new AuthService({
  mailer: authMailer,
  otpHasher: passwordHasher,
  otpRepository: createAuthOtpRepository(prisma),
  passwordHasher,
  tokenService: jwtTokenService,
  userRepository: createAuthUserRepository(prisma),
});

export async function register(request: Request, response: Response) {
  const result = await authService.register(registerSchema.parse(request.body));
  response.status(201).json(result);
}

export async function login(request: Request, response: Response) {
  const result = await authService.login(loginSchema.parse(request.body));
  response.json(result);
}

export async function confirmOtp(request: Request, response: Response) {
  const result = await authService.confirmOtp(confirmOtpSchema.parse(request.body));
  response.json(result);
}

export async function continueAsGuest(request: Request, response: Response) {
  const result = await authService.continueAsGuest(guestSchema.parse(request.body));
  response.status(201).json(result);
}

export async function me(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const user = await authService.getCurrentUser(auth.userId);
  response.json({ user });
}
