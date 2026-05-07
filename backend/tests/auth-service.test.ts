import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AuthService } from '../src/modules/auth/auth.service.js';
import type {
  AuthMailer,
  AuthOtpRepository,
  AuthTokenService,
  AuthUserRepository,
  PasswordHasher,
} from '../src/modules/auth/auth.types.js';

type TestUser = Awaited<ReturnType<AuthUserRepository['createRegisteredUser']>>;
type TestOtp = Awaited<ReturnType<AuthOtpRepository['createOtpChallenge']>>;

function createMemoryDeps() {
  const users = new Map<string, TestUser>();
  const otps = new Map<string, TestOtp & { codeHash: string }>();
  const sentEmails: Array<{ to: string; code: string; purpose: 'REGISTER' | 'LOGIN' }> = [];
  let userSequence = 0;
  let otpSequence = 0;

  const userRepository: AuthUserRepository = {
    async createGuestUser(input) {
      userSequence += 1;
      const user = {
        createdAt: new Date('2026-04-28T20:00:00.000Z'),
        friendCode: `G${userSequence}ABCDEF`,
        id: `guest-${userSequence}`,
        managerName: input.managerName,
        email: null,
        passwordHash: null,
        type: 'GUEST' as const,
        emailVerified: true,
        wilaya: null,
      };
      users.set(user.id, user);
      return user;
    },
    async createRegisteredUser(input) {
      userSequence += 1;
      const user = {
        createdAt: new Date('2026-04-28T20:00:00.000Z'),
        friendCode: `R${userSequence}ABCDEF`,
        id: `user-${userSequence}`,
        managerName: input.managerName,
        email: input.email,
        passwordHash: input.passwordHash,
        type: 'REGISTERED' as const,
        emailVerified: false,
        wilaya: null,
      };
      users.set(input.email, user);
      users.set(user.id, user);
      return user;
    },
    async findRegisteredUserByEmail(email) {
      return users.get(email) ?? null;
    },
    async findUserById(userId) {
      return users.get(userId) ?? null;
    },
    async markEmailVerified(userId) {
      for (const [email, user] of users.entries()) {
        if (user.id === userId) {
          const verified = { ...user, emailVerified: true };
          users.set(email, verified);
          users.set(userId, verified);
          return verified;
        }
      }
      return null;
    },
    async updateRegisteredUserCredentials(email, input) {
      const existing = users.get(email);
      assert.ok(existing);
      const updated = {
        ...existing,
        managerName: input.managerName,
        passwordHash: input.passwordHash,
        emailVerified: false,
      };
      users.set(email, updated);
      users.set(updated.id, updated);
      return updated;
    },
  };

  const otpRepository: AuthOtpRepository = {
    async consumeOtpChallenge(id) {
      const otp = otps.get(id);
      if (otp) {
        otps.set(id, { ...otp, consumedAt: new Date() });
      }
    },
    async createOtpChallenge(input) {
      otpSequence += 1;
      const otp = {
        id: `otp-${otpSequence}`,
        email: input.email,
        userId: input.userId,
        purpose: input.purpose,
        codeHash: input.codeHash,
        attempts: 0,
        expiresAt: input.expiresAt,
        consumedAt: null,
      };
      otps.set(otp.id, otp);
      return otp;
    },
    async findActiveOtpChallenge(input) {
      for (const otp of otps.values()) {
        if (
          otp.id === input.challengeId &&
          otp.email === input.email &&
          otp.purpose === input.purpose &&
          otp.consumedAt === null
        ) {
          return otp;
        }
      }
      return null;
    },
    async incrementOtpAttempts(id) {
      const otp = otps.get(id);
      if (otp) {
        otps.set(id, { ...otp, attempts: otp.attempts + 1 });
      }
    },
  };

  const passwordHasher: PasswordHasher = {
    compare: async (plain, hash) => hash === `hashed:${plain}`,
    hash: async (plain) => `hashed:${plain}`,
  };

  const tokenService: AuthTokenService = {
    sign: async (payload) => `token:${payload.sub}:${payload.userType}`,
  };

  const mailer: AuthMailer = {
    sendOtp: async (input) => {
      sentEmails.push(input);
    },
  };

  const service = new AuthService({
    clock: () => new Date('2026-04-28T20:00:00.000Z'),
    mailer,
    otpGenerator: () => '123456',
    otpHasher: passwordHasher,
    otpRepository,
    passwordHasher,
    tokenService,
    userRepository,
  });

  return { sentEmails, service, users };
}

describe('AuthService', () => {
  it('registers a manager and sends an OTP without returning the code', async () => {
    const { sentEmails, service } = createMemoryDeps();

    const result = await service.register({
      email: 'coach@club.dz',
      managerName: 'Coach DZ',
      password: 'terrain2026',
    });

    assert.equal(result.email, 'coach@club.dz');
    assert.equal(result.purpose, 'REGISTER');
    assert.equal(result.challengeId, 'otp-1');
    assert.equal('code' in result, false);
    assert.deepEqual(sentEmails, [{ to: 'coach@club.dz', code: '123456', purpose: 'REGISTER' }]);
  });

  it('confirms register OTP and returns an access token', async () => {
    const { service } = createMemoryDeps();
    const challenge = await service.register({
      email: 'coach@club.dz',
      managerName: 'Coach DZ',
      password: 'terrain2026',
    });

    const result = await service.confirmOtp({
      challengeId: challenge.challengeId,
      code: '123456',
      email: 'coach@club.dz',
      purpose: 'REGISTER',
    });

    assert.equal(result.accessToken, 'token:user-1:REGISTERED');
    assert.equal(result.user.createdAt, '2026-04-28T20:00:00.000Z');
    assert.equal(result.user.emailVerified, true);
  });

  it('returns the current authenticated user by id', async () => {
    const { service } = createMemoryDeps();
    const challenge = await service.register({
      email: 'coach@club.dz',
      managerName: 'Coach DZ',
      password: 'terrain2026',
    });
    await service.confirmOtp({
      challengeId: challenge.challengeId,
      code: '123456',
      email: 'coach@club.dz',
      purpose: 'REGISTER',
    });

    const user = await service.getCurrentUser('user-1');

    assert.equal(user.managerName, 'Coach DZ');
    assert.equal(user.email, 'coach@club.dz');
    assert.equal(user.type, 'REGISTERED');
    assert.equal(user.wilaya, null);
  });

  it('requires password before sending a login OTP', async () => {
    const { sentEmails, service } = createMemoryDeps();
    const challenge = await service.register({
      email: 'coach@club.dz',
      managerName: 'Coach DZ',
      password: 'terrain2026',
    });
    await service.confirmOtp({
      challengeId: challenge.challengeId,
      code: '123456',
      email: 'coach@club.dz',
      purpose: 'REGISTER',
    });

    const login = await service.login({ email: 'coach@club.dz', password: 'terrain2026' });

    assert.equal(login.purpose, 'LOGIN');
    assert.equal(login.challengeId, 'otp-2');
    assert.equal(sentEmails.at(-1)?.purpose, 'LOGIN');
  });

  it('creates a guest session with a manager name and without email or password', async () => {
    const { service } = createMemoryDeps();

    const result = await service.continueAsGuest({ managerName: 'Coach Invité' });

    assert.equal(result.accessToken, 'token:guest-1:GUEST');
    assert.equal(result.user.type, 'GUEST');
    assert.equal(result.user.email, null);
    assert.equal(result.user.managerName, 'Coach Invité');
  });
});
