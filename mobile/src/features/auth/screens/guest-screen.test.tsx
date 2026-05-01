import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';

import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { continueAsGuest } from '@/features/auth/api/auth-api';

import { GuestScreen } from './guest-screen';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    replace: jest.fn(),
  },
}));

jest.mock('@/core/storage/auth-token-storage', () => ({
  authTokenStorage: {
    getGuest: jest.fn(),
    rememberGuest: jest.fn(),
    set: jest.fn(),
  },
}));

jest.mock('@/features/auth/api/auth-api', () => ({
  continueAsGuest: jest.fn(),
}));

describe('GuestScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue(null);
    jest.mocked(continueAsGuest).mockResolvedValue({
      accessToken: 'new-guest-token',
      user: {
        createdAt: '2026-08-15T10:00:00.000Z',
        email: null,
        emailVerified: true,
        id: 'guest-1',
        managerName: 'Manager DZ',
        type: 'GUEST',
        wilaya: null,
      },
    });
  });

  it('asks for a manager name and explains account linking', () => {
    render(<GuestScreen />);

    expect(screen.getByText('Mode invité')).toBeTruthy();
    expect(screen.getByLabelText('Nom du manager invité')).toBeTruthy();
    expect(screen.getByText(/lier ce profil à un email/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Entrer en invité' })).toBeTruthy();
  });

  it('uses the current auth visual theme instead of the old pitch layout', () => {
    const view = render(<GuestScreen />);

    expect(screen.getByTestId('guest-background')).toBeTruthy();
    expect(screen.getByTestId('guest-fixed-layout')).toBeTruthy();
    expect(view.UNSAFE_queryByType(ScrollView)).toBeNull();
  });

  it('resumes the previous guest session instead of creating a new guest', async () => {
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue('saved-guest-token');

    render(<GuestScreen />);

    fireEvent.changeText(screen.getByLabelText('Nom du manager invité'), 'Manager DZ');
    fireEvent.press(screen.getByRole('button', { name: 'Entrer en invité' }));

    await waitFor(() => {
      expect(authTokenStorage.set).toHaveBeenCalledWith('saved-guest-token');
      expect(continueAsGuest).not.toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/club-gate');
    });
  });

  it('resumes a saved guest session on screen open without asking the manager name', async () => {
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue('saved-guest-token');

    render(<GuestScreen />);

    await waitFor(() => {
      expect(authTokenStorage.set).toHaveBeenCalledWith('saved-guest-token');
      expect(continueAsGuest).not.toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/club-gate');
    });
  });

  it('remembers a new guest session for future resumes', async () => {
    render(<GuestScreen />);

    fireEvent.changeText(screen.getByLabelText('Nom du manager invité'), 'Manager DZ');
    fireEvent.press(screen.getByRole('button', { name: 'Entrer en invité' }));

    await waitFor(() => {
      expect(continueAsGuest).toHaveBeenCalledWith({ managerName: 'Manager DZ' });
      expect(authTokenStorage.set).toHaveBeenCalledWith('new-guest-token');
      expect(authTokenStorage.rememberGuest).toHaveBeenCalledWith('new-guest-token');
      expect(router.replace).toHaveBeenCalledWith('/club-gate');
    });
  });
});
