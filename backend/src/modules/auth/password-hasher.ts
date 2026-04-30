import bcrypt from 'bcryptjs';

import type { PasswordHasher } from './auth.types.js';

const BCRYPT_ROUNDS = 12;

export const passwordHasher: PasswordHasher = {
  compare: (plain, hash) => bcrypt.compare(plain, hash),
  hash: (plain) => bcrypt.hash(plain, BCRYPT_ROUNDS),
};
