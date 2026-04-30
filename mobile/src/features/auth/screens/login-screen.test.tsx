import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { startLogin } from '@/features/auth/api/auth-api';

import { LoginScreen } from './login-screen';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
  },
}));

jest.mock('@/core/storage/auth-token-storage', () => ({
  authTokenStorage: {
    getGuest: jest.fn(),
    set: jest.fn(),
  },
}));

jest.mock('@/features/auth/api/auth-api', () => ({
  startLogin: jest.fn(),
}));

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue(null);
    jest.mocked(startLogin).mockResolvedValue({
      challengeId: 'challenge-1',
      email: 'manager@club.dz',
      expiresAt: '2026-04-29T12:00:00.000Z',
      purpose: 'LOGIN',
    });
  });

  it('renders the football simulator login actions', () => {
    render(<LoginScreen />);

    expect(screen.getByTestId('login-background')).toBeTruthy();
    expect(screen.queryByText('MANAGER DZ')).toBeNull();
    expect(screen.queryByText('Football')).toBeNull();
    expect(screen.getByText('Connexion')).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByLabelText('Mot de passe')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Devenir champion' })).toBeTruthy();
    expect(screen.getByRole('button', { name: "Continuer en tant qu'invité" })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Créer un compte' })).toBeTruthy();
  });

  it('opens the guest manager name screen only when no guest session exists', async () => {
    render(<LoginScreen />);

    fireEvent.press(screen.getByRole('button', { name: "Continuer en tant qu'invité" }));

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/guest');
      expect(authTokenStorage.set).not.toHaveBeenCalled();
    });
  });

  it('resumes a saved guest session without asking the manager name again', async () => {
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue('saved-guest-token');

    render(<LoginScreen />);

    fireEvent.press(screen.getByRole('button', { name: "Continuer en tant qu'invité" }));

    await waitFor(() => {
      expect(authTokenStorage.set).toHaveBeenCalledWith('saved-guest-token');
      expect(router.replace).toHaveBeenCalledWith('/club-gate');
      expect(router.push).not.toHaveBeenCalledWith('/guest');
    });
  });

  it('shows the special loading screen while connecting', async () => {
    jest.mocked(startLogin).mockImplementation(() => new Promise(() => {}));

    render(<LoginScreen />);

    fireEvent.changeText(screen.getByLabelText('Email'), 'manager@club.dz');
    fireEvent.changeText(screen.getByLabelText('Mot de passe'), 'terrain2026');
    fireEvent.press(screen.getByRole('button', { name: 'Devenir champion' }));

    expect(await screen.findByTestId('game-loading-background')).toBeTruthy();
    expect(screen.getByText('Connexion...')).toBeTruthy();
    expect(screen.getByTestId('game-loading-progress')).toBeTruthy();
  });
});
