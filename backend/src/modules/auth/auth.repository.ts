import type { PrismaClient } from '@prisma/client';

import type {
  AuthOtpRepository,
  AuthUser,
  AuthUserRepository,
  OtpChallenge,
} from './auth.types.js';
import { generateFriendCode } from '../friends/friends.repository.js';

async function generateUniqueFriendCode(prisma: PrismaClient): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = generateFriendCode();
    const existing = await prisma.user.findUnique({ where: { friendCode: code } });
    if (!existing) {
      return code;
    }
  }
  throw new Error('Unable to generate a unique friend code after 20 attempts.');
}

export function createAuthUserRepository(prisma: PrismaClient): AuthUserRepository {
  return {
    async createGuestUser(input) {
      const friendCode = await generateUniqueFriendCode(prisma);
      const user = await prisma.user.create({
        data: {
          emailVerified: true,
          friendCode,
          managerName: input.managerName,
          type: 'GUEST',
        },
        include: userInclude,
      });
      return mapUser(user);
    },
    async createRegisteredUser(input) {
      const friendCode = await generateUniqueFriendCode(prisma);
      const user = await prisma.user.create({
        data: {
          email: input.email,
          emailVerified: false,
          friendCode,
          managerName: input.managerName,
          passwordHash: input.passwordHash,
          type: 'REGISTERED',
        },
        include: userInclude,
      });
      return mapUser(user);
    },
    async findRegisteredUserByEmail(email) {
      const user = await prisma.user.findFirst({
        include: userInclude,
        where: {
          email,
          type: 'REGISTERED',
        },
      });
      return user ? mapUser(user) : null;
    },
    async findUserById(userId) {
      const user = await prisma.user.findUnique({
        include: userInclude,
        where: {
          id: userId,
        },
      });
      return user ? mapUser(user) : null;
    },
    async markEmailVerified(userId) {
      const user = await prisma.user.update({
        data: {
          emailVerified: true,
        },
        include: userInclude,
        where: {
          id: userId,
        },
      });
      return mapUser(user);
    },
    async updateRegisteredUserCredentials(email, input) {
      const user = await prisma.user.update({
        data: {
          emailVerified: false,
          managerName: input.managerName,
          passwordHash: input.passwordHash,
        },
        include: userInclude,
        where: {
          email,
        },
      });
      return mapUser(user);
    },
  };
}

const userInclude = {
  wilayaGeo: true,
};

export function createAuthOtpRepository(prisma: PrismaClient): AuthOtpRepository {
  return {
    async consumeOtpChallenge(id) {
      await prisma.otpCode.update({
        data: {
          consumedAt: new Date(),
        },
        where: {
          id,
        },
      });
    },
    async createOtpChallenge(input) {
      const challenge = await prisma.otpCode.create({
        data: {
          codeHash: input.codeHash,
          email: input.email,
          expiresAt: input.expiresAt,
          purpose: input.purpose,
          userId: input.userId,
        },
      });
      return mapOtp(challenge);
    },
    async findActiveOtpChallenge(input) {
      const challenge = await prisma.otpCode.findFirst({
        orderBy: {
          createdAt: 'desc',
        },
        where: {
          consumedAt: null,
          email: input.email,
          id: input.challengeId,
          purpose: input.purpose,
        },
      });
      return challenge ? mapOtp(challenge) : null;
    },
    async incrementOtpAttempts(id) {
      await prisma.otpCode.update({
        data: {
          attempts: {
            increment: 1,
          },
        },
        where: {
          id,
        },
      });
    },
  };
}

function mapUser(user: {
  createdAt: Date;
  email: string | null;
  emailVerified: boolean;
  friendCode?: string;
  id: string;
  managerName: string;
  passwordHash: string | null;
  type: 'REGISTERED' | 'GUEST';
  wilayaGeo?: {
    name: string;
  } | null;
  wilaya?: {
    name: string;
  } | null;
  wilayaId?: string | null;
}): AuthUser {
  return {
    createdAt: user.createdAt,
    email: user.email,
    emailVerified: user.emailVerified,
    friendCode: user.friendCode ?? '',
    id: user.id,
    managerName: user.managerName,
    passwordHash: user.passwordHash,
    type: user.type,
    wilaya: user.wilayaGeo?.name ?? user.wilaya?.name ?? null,
  };
}

function mapOtp(otp: {
  attempts: number;
  codeHash: string;
  consumedAt: Date | null;
  email: string;
  expiresAt: Date;
  id: string;
  purpose: 'REGISTER' | 'LOGIN';
  userId: string | null;
}): OtpChallenge {
  return {
    attempts: otp.attempts,
    codeHash: otp.codeHash,
    consumedAt: otp.consumedAt,
    email: otp.email,
    expiresAt: otp.expiresAt,
    id: otp.id,
    purpose: otp.purpose,
    userId: otp.userId,
  };
}
