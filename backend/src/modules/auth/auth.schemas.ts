import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  managerName: z.string().trim().min(2).max(60),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
});

export const confirmOtpSchema = z.object({
  challengeId: z.string().min(1),
  code: z.string().regex(/^\d{6}$/),
  email: z.string().trim().email().toLowerCase(),
  purpose: z.enum(['REGISTER', 'LOGIN']),
});

export const guestSchema = z.object({
  managerName: z.string().trim().min(2).max(60),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ConfirmOtpInput = z.infer<typeof confirmOtpSchema>;
export type GuestInput = z.infer<typeof guestSchema>;
