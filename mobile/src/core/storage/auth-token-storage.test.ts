import { secureStorage } from './secure-storage';
import { authTokenStorage } from './auth-token-storage';

jest.mock('./secure-storage', () => ({
  secureStorage: {
    getItem: jest.fn(),
    removeItem: jest.fn(),
    setItem: jest.fn(),
  },
}));

describe('authTokenStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('keeps the active token separate from the resumable guest token', async () => {
    await authTokenStorage.set('active-token');
    await authTokenStorage.rememberGuest('guest-token');
    await authTokenStorage.remove();

    expect(secureStorage.setItem).toHaveBeenCalledWith(
      'football-simulator-dz-token',
      'active-token',
    );
    expect(secureStorage.setItem).toHaveBeenCalledWith(
      'football-simulator-dz-guest-token',
      'guest-token',
    );
    expect(secureStorage.removeItem).toHaveBeenCalledWith('football-simulator-dz-token');
    expect(secureStorage.removeItem).not.toHaveBeenCalledWith('football-simulator-dz-guest-token');
  });

  it('can forget a stale resumable guest token', async () => {
    await authTokenStorage.removeGuest();

    expect(secureStorage.removeItem).toHaveBeenCalledWith('football-simulator-dz-guest-token');
  });
});
