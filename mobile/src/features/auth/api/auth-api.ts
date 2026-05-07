import { z } from 'zod';

import { getJson, postJson } from '@/core/network/api-client';

const otpChallengeSchema = z.object({
  challengeId: z.string(),
  email: z.string().email(),
  expiresAt: z.string(),
  purpose: z.enum(['REGISTER', 'LOGIN']),
});

const authUserSchema = z.object({
  createdAt: z.string(),
  email: z.string().email().nullable(),
  emailVerified: z.boolean(),
  friendCode: z.string().optional().default('').catch(''),
  id: z.string(),
  managerName: z.string(),
  type: z.enum(['REGISTERED', 'GUEST']),
  wilaya: z.string().nullable().optional().default(null),
});

const authSessionSchema = z.object({
  accessToken: z.string(),
  user: authUserSchema,
});

const currentUserResponseSchema = z.object({
  user: authUserSchema,
});

export type OtpChallenge = z.infer<typeof otpChallengeSchema>;
export type AuthSession = z.infer<typeof authSessionSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type OtpPurpose = OtpChallenge['purpose'];

export function registerManager(input: { email: string; managerName: string; password: string }) {
  return postJson('/auth/register', otpChallengeSchema, input);
}

export function startLogin(input: { email: string; password: string }) {
  return postJson('/auth/login', otpChallengeSchema, input);
}

export function confirmOtp(input: {
  challengeId: string;
  code: string;
  email: string;
  purpose: OtpPurpose;
}) {
  return postJson('/auth/otp/confirm', authSessionSchema, input);
}

export function continueAsGuest(input: { managerName: string }) {
  return postJson('/auth/guest', authSessionSchema, input);
}

export function getCurrentUser() {
  return getJson('/auth/me', currentUserResponseSchema);
}
