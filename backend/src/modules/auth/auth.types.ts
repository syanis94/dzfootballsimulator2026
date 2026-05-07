export type UserType = 'REGISTERED' | 'GUEST';
export type OtpPurpose = 'REGISTER' | 'LOGIN';

export type AuthUser = {
  createdAt: Date;
  friendCode: string;
  id: string;
  managerName: string;
  email: string | null;
  passwordHash: string | null;
  type: UserType;
  emailVerified: boolean;
  wilaya: string | null;
};

export type OtpChallenge = {
  id: string;
  email: string;
  userId: string | null;
  purpose: OtpPurpose;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
  consumedAt: Date | null;
};

export type PublicAuthUser = {
  createdAt: string;
  friendCode: string;
  id: string;
  managerName: string;
  email: string | null;
  type: UserType;
  emailVerified: boolean;
  wilaya: string | null;
};

export type AuthUserRepository = {
  createGuestUser: (input: { managerName: string }) => Promise<AuthUser>;
  createRegisteredUser: (input: {
    email: string;
    managerName: string;
    passwordHash: string;
  }) => Promise<AuthUser>;
  findRegisteredUserByEmail: (email: string) => Promise<AuthUser | null>;
  findUserById: (userId: string) => Promise<AuthUser | null>;
  markEmailVerified: (userId: string) => Promise<AuthUser | null>;
  updateRegisteredUserCredentials: (
    email: string,
    input: { managerName: string; passwordHash: string },
  ) => Promise<AuthUser>;
};

export type AuthOtpRepository = {
  consumeOtpChallenge: (id: string) => Promise<void>;
  createOtpChallenge: (input: {
    codeHash: string;
    email: string;
    expiresAt: Date;
    purpose: OtpPurpose;
    userId: string | null;
  }) => Promise<OtpChallenge>;
  findActiveOtpChallenge: (input: {
    challengeId: string;
    email: string;
    purpose: OtpPurpose;
  }) => Promise<OtpChallenge | null>;
  incrementOtpAttempts: (id: string) => Promise<void>;
};

export type PasswordHasher = {
  compare: (plain: string, hash: string) => Promise<boolean>;
  hash: (plain: string) => Promise<string>;
};

export type AuthTokenService = {
  sign: (payload: { sub: string; userType: UserType }) => Promise<string>;
};

export type AuthMailer = {
  sendOtp: (input: { code: string; purpose: OtpPurpose; to: string }) => Promise<void>;
};
