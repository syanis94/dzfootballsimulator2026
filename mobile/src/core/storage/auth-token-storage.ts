import { secureStorage } from '@/core/storage/secure-storage';

const AUTH_TOKEN_KEY = 'football-simulator-dz-token';
const GUEST_TOKEN_KEY = 'football-simulator-dz-guest-token';

export const authTokenStorage = {
  get: () => secureStorage.getItem(AUTH_TOKEN_KEY),
  getGuest: () => secureStorage.getItem(GUEST_TOKEN_KEY),
  rememberGuest: (token: string) => secureStorage.setItem(GUEST_TOKEN_KEY, token),
  remove: () => secureStorage.removeItem(AUTH_TOKEN_KEY),
  removeGuest: () => secureStorage.removeItem(GUEST_TOKEN_KEY),
  set: (token: string) => secureStorage.setItem(AUTH_TOKEN_KEY, token),
};
