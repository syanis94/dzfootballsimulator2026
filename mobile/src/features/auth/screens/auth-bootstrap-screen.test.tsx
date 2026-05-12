import { render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { authTokenStorage } from '@/core/storage/auth-token-storage';

import { AuthBootstrapScreen } from './auth-bootstrap-screen';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
  },
}));

jest.mock('@/core/storage/auth-token-storage', () => ({
  authTokenStorage: {
    get: jest.fn(),
    getGuest: jest.fn(),
    set: jest.fn(),
  },
}));

describe('AuthBootstrapScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('keeps an existing session connected after app restart', async () => {
    jest.mocked(authTokenStorage.get).mockResolvedValue('saved-token');
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue(null);

    render(<AuthBootstrapScreen />);

    expect(screen.getByTestId('game-loading-background')).toBeTruthy();
    expect(screen.getByTestId('game-loading-progress')).toBeTruthy();

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/club-gate');
    });
    expect(screen.queryByRole('button', { name: 'Devenir champion' })).toBeNull();
  });

  it('shows the login screen when no session is stored', async () => {
    jest.mocked(authTokenStorage.get).mockResolvedValue(null);
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue(null);

    render(<AuthBootstrapScreen />);

    expect(await screen.findByRole('button', { name: 'Devenir champion' })).toBeTruthy();
  });

  it('restores a remembered guest session when the active token is missing', async () => {
    jest.mocked(authTokenStorage.get).mockResolvedValue(null);
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue('remembered-guest-token');

    render(<AuthBootstrapScreen />);

    await waitFor(() => {
      expect(authTokenStorage.set).toHaveBeenCalledWith('remembered-guest-token');
      expect(router.replace).toHaveBeenCalledWith('/club-gate');
    });
    expect(screen.queryByRole('button', { name: 'Devenir champion' })).toBeNull();
  });
});
