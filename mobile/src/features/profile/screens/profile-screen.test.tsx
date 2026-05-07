import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';

import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getCurrentUser } from '@/features/auth/api/auth-api';
import { getMyClub } from '@/features/clubs/api/clubs-api';

import { ProfileScreen } from './profile-screen';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    push: jest.fn(),
    replace: jest.fn(),
  },
}));

jest.mock('@/core/storage/auth-token-storage', () => ({
  authTokenStorage: {
    remove: jest.fn(),
  },
}));

jest.mock('@/features/auth/api/auth-api', () => ({
  getCurrentUser: jest.fn(),
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
}));

function TestProviders({ children }: PropsWithChildren) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        gcTime: Infinity,
        retry: false,
      },
    },
  });

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('ProfileScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.mocked(getCurrentUser).mockResolvedValue({
      user: {
        createdAt: '2026-08-15T10:00:00.000Z',
        email: 'managerdz@email.com',
        emailVerified: true,
        friendCode: 'TESTCODE1',
        id: 'user-1',
        managerName: 'Manager DZ',
        type: 'REGISTERED',
        wilaya: 'Bejaia',
      },
    });
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Bejaia',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'Bejaia FC',
        needsInterview: false,
        stadiumName: 'Stade de Bejaia',
        ultrasName: 'Ultras Bejaia',
        wilaya: 'Bejaia',
      },
    });
  });

  it('renders the compact landscape profile dashboard with real account and club data', async () => {
    render(<ProfileScreen />, { wrapper: TestProviders });

    expect(screen.getByTestId('profile-background')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('profile-content').props.style)).toEqual(
      expect.objectContaining({
        flex: 1,
        height: '100%',
        overflow: 'hidden',
        width: '100%',
      }),
    );
    expect(screen.getByText('Profil')).toBeTruthy();
    expect((await screen.findAllByText('Manager DZ')).length).toBeGreaterThan(0);
    expect((await screen.findAllByText('Bejaia FC')).length).toBeGreaterThan(0);
    expect(await screen.findByText('managerdz@email.com')).toBeTruthy();
    expect(screen.getByText('15 Août 2026')).toBeTruthy();
    expect(screen.getByText('Informations du compte')).toBeTruthy();
    expect(screen.getByText('Préférences')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('profile-account-panel').props.style)).toEqual(
      expect.objectContaining({ flex: 1.38 }),
    );
    expect(StyleSheet.flatten(screen.getByTestId('profile-preferences-panel').props.style)).toEqual(
      expect.objectContaining({ flex: 0.58 }),
    );
    expect(screen.getByText('Sécurité')).toBeTruthy();
    expect(screen.getByText('Statistiques de carrière')).toBeTruthy();
    expect(screen.getByText('Dernières réalisations')).toBeTruthy();
    expect(screen.getByTestId('profile-career-scroll')).toBeTruthy();
    expect(screen.getByTestId('profile-actions-scroll')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Réglages' })).toBeTruthy();
    expect(screen.queryByText('Connexion')).toBeNull();
    expect(screen.queryByText('Google')).toBeNull();
    expect(screen.queryByText('Difficulté du jeu')).toBeNull();
    expect(screen.queryByText('Vitesse du jeu')).toBeNull();
    expect(screen.getByText('Se déconnecter')).toBeTruthy();
  });

  it('opens settings from the top action', async () => {
    render(<ProfileScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Réglages' }));

    expect(router.push).toHaveBeenCalledWith('/settings');
  });

  it('shows account linking instead of password for guest managers', async () => {
    jest.mocked(getCurrentUser).mockResolvedValue({
      user: {
        createdAt: '2026-08-15T10:00:00.000Z',
        email: null,
        emailVerified: true,
        friendCode: 'TESTCODE2',
        id: 'guest-1',
        managerName: 'Invité DZ',
        type: 'GUEST',
        wilaya: null,
      },
    });

    render(<ProfileScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Invité DZ')).length).toBeGreaterThan(0);
    expect(screen.getByText('Lier ce compte à un email')).toBeTruthy();
    expect(screen.queryByText('Mot de passe')).toBeNull();
  });

  it('logs out from the danger action', async () => {
    jest.mocked(authTokenStorage.remove).mockResolvedValue(undefined);

    render(<ProfileScreen />, { wrapper: TestProviders });

    fireEvent.press(screen.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => {
      expect(authTokenStorage.remove).toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/login');
    });
  });
});
