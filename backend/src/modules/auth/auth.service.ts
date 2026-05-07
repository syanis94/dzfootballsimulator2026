import { AppError } from '../../http/app-error.js';
import type {
  AuthMailer,
  AuthOtpRepository,
  AuthTokenService,
  AuthUser,
  AuthUserRepository,
  OtpPurpose,
  PasswordHasher,
  PublicAuthUser,
} from './auth.types.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

type AuthServiceDeps = {
  clock?: () => Date;
  mailer: AuthMailer;
  otpGenerator?: () => string;
  otpHasher: PasswordHasher;
  otpRepository: AuthOtpRepository;
  passwordHasher: PasswordHasher;
  tokenService: AuthTokenService;
  userRepository: AuthUserRepository;
};

type OtpResponse = {
  challengeId: string;
  email: string;
  expiresAt: string;
  purpose: OtpPurpose;
};

export class AuthService {
  private readonly clock: () => Date;
  private readonly otpGenerator: () => string;

  constructor(private readonly deps: AuthServiceDeps) {
    this.clock = deps.clock ?? (() => new Date());
    this.otpGenerator = deps.otpGenerator ?? generateSixDigitOtp;
  }

  async register(input: {
    email: string;
    managerName: string;
    password: string;
  }): Promise<OtpResponse> {
    const email = normalizeEmail(input.email);
    const passwordHash = await this.deps.passwordHasher.hash(input.password);
    const existingUser = await this.deps.userRepository.findRegisteredUserByEmail(email);

    if (existingUser?.emailVerified) {
      throw new AppError('Cet email est déjà inscrit.', 409, 'EMAIL_ALREADY_REGISTERED');
    }

    const user = existingUser
      ? await this.deps.userRepository.updateRegisteredUserCredentials(email, {
        managerName: input.managerName.trim(),
        passwordHash,
      })
      : await this.deps.userRepository.createRegisteredUser({
          email,
          managerName: input.managerName.trim(),
          passwordHash,
        });

    return this.createAndSendOtp(user, 'REGISTER');
  }

  async login(input: { email: string; password: string }): Promise<OtpResponse> {
    const email = normalizeEmail(input.email);
    const user = await this.deps.userRepository.findRegisteredUserByEmail(email);

    if (!user?.passwordHash) {
      throw invalidCredentials();
    }

    const passwordMatches = await this.deps.passwordHasher.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw invalidCredentials();
    }

    if (!user.emailVerified) {
      return this.createAndSendOtp(user, 'REGISTER');
    }

    return this.createAndSendOtp(user, 'LOGIN');
  }

  async confirmOtp(input: {
    challengeId: string;
    code: string;
    email: string;
    purpose: OtpPurpose;
  }): Promise<{ accessToken: string; user: PublicAuthUser }> {
    const email = normalizeEmail(input.email);
    const challenge = await this.deps.otpRepository.findActiveOtpChallenge({
      challengeId: input.challengeId,
      email,
      purpose: input.purpose,
    });

    if (!challenge || challenge.expiresAt <= this.clock()) {
      throw new AppError('Le code OTP est invalide ou expiré.', 400, 'OTP_INVALID');
    }

    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
      throw new AppError('Trop de tentatives OTP.', 429, 'OTP_TOO_MANY_ATTEMPTS');
    }

    const codeMatches = await this.deps.otpHasher.compare(input.code, challenge.codeHash);
    if (!codeMatches) {
      await this.deps.otpRepository.incrementOtpAttempts(challenge.id);
      throw new AppError('Le code OTP est invalide.', 400, 'OTP_INVALID');
    }

    await this.deps.otpRepository.consumeOtpChallenge(challenge.id);

    const user = await this.resolveOtpUser(challenge.userId, email, input.purpose);
    const accessToken = await this.deps.tokenService.sign({ sub: user.id, userType: user.type });

    return { accessToken, user: toPublicUser(user) };
  }

  async continueAsGuest(input: { managerName: string }): Promise<{ accessToken: string; user: PublicAuthUser }> {
    const user = await this.deps.userRepository.createGuestUser({
      managerName: input.managerName.trim(),
    });
    const accessToken = await this.deps.tokenService.sign({ sub: user.id, userType: user.type });

    return { accessToken, user: toPublicUser(user) };
  }

  async getCurrentUser(userId: string): Promise<PublicAuthUser> {
    const user = await this.deps.userRepository.findUserById(userId);
    if (!user) {
      throw new AppError('Utilisateur introuvable.', 404, 'USER_NOT_FOUND');
    }

    return toPublicUser(user);
  }

  private async createAndSendOtp(user: AuthUser, purpose: OtpPurpose): Promise<OtpResponse> {
    if (!user.email) {
      throw new AppError("L'email du compte est introuvable.", 500, 'AUTH_USER_INVALID');
    }

    const code = this.otpGenerator();
    const codeHash = await this.deps.otpHasher.hash(code);
    const expiresAt = new Date(this.clock().getTime() + OTP_TTL_MS);
    const challenge = await this.deps.otpRepository.createOtpChallenge({
      codeHash,
      email: user.email,
      expiresAt,
      purpose,
      userId: user.id,
    });

    await this.deps.mailer.sendOtp({ code, purpose, to: user.email });

    return {
      challengeId: challenge.id,
      email: user.email,
      expiresAt: expiresAt.toISOString(),
      purpose,
    };
  }

  private async resolveOtpUser(
    userId: string | null,
    email: string,
    purpose: OtpPurpose,
  ): Promise<AuthUser> {
    if (purpose === 'REGISTER') {
      if (!userId) {
        throw new AppError("Le code OTP n'est pas lié à un utilisateur.", 400, 'OTP_INVALID');
      }
      const verifiedUser = await this.deps.userRepository.markEmailVerified(userId);
      if (!verifiedUser) {
        throw new AppError('Utilisateur introuvable.', 404, 'USER_NOT_FOUND');
      }
      return verifiedUser;
    }

    const user = await this.deps.userRepository.findRegisteredUserByEmail(email);
    if (!user) {
      throw new AppError('Utilisateur introuvable.', 404, 'USER_NOT_FOUND');
    }
    return user;
  }
}

function generateSixDigitOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function invalidCredentials() {
  return new AppError('Email ou mot de passe invalide.', 401, 'INVALID_CREDENTIALS');
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function toPublicUser(user: AuthUser): PublicAuthUser {
  return {
    createdAt: user.createdAt.toISOString(),
    email: user.email,
    emailVerified: user.emailVerified,
    friendCode: user.friendCode,
    id: user.id,
    managerName: user.managerName,
    type: user.type,
    wilaya: user.wilaya,
  };
}
