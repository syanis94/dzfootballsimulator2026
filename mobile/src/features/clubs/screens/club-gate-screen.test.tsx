import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { PropsWithChildren } from 'react';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getCurrentUser } from '@/features/auth/api/auth-api';
import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMySeason } from '@/features/competitions/api/competitions-api';
import { getMyClubFacilities } from '@/features/facilities/api/facilities-api';
import { getMyDivisionNews } from '@/features/news/api/news-api';
import { getMyTactic } from '@/features/tactics/api/tactics-api';

import { ClubGateScreen } from './club-gate-screen';

jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
  },
}));

jest.mock('@/core/storage/auth-token-storage', () => ({
  authTokenStorage: {
    get: jest.fn(),
    getGuest: jest.fn(),
    remove: jest.fn(),
    removeGuest: jest.fn(),
    set: jest.fn(),
  },
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
}));

jest.mock('@/features/auth/api/auth-api', () => ({
  getCurrentUser: jest.fn(),
}));

jest.mock('@/features/competitions/api/competitions-api', () => ({
  getMySeason: jest.fn().mockResolvedValue(null),
}));

jest.mock('@/features/tactics/api/tactics-api', () => ({
  getMyTactic: jest.fn().mockResolvedValue(null),
}));

jest.mock('@/features/facilities/api/facilities-api', () => ({
  getMyClubFacilities: jest.fn().mockResolvedValue(null),
}));

jest.mock('@/features/news/api/news-api', () => ({
  getMyDivisionNews: jest.fn().mockResolvedValue({ articles: [] }),
}));

function Wrapper({ children }: PropsWithChildren) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const clubFixture = {
  awayKitId: 'away-01',
  city: 'Oran',
  crestId: 'crest-01',
  homeKitId: 'home-01',
  id: 'club-1',
  name: 'MC DZ',
  needsInterview: false,
  stadiumName: 'Stade DZ',
  ultrasName: 'Ultras DZ',
  wilaya: 'Oran',
};

describe('ClubGateScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(authTokenStorage.get).mockResolvedValue('active-token');
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue(null);
    jest.mocked(getCurrentUser).mockResolvedValue({
      user: {
        createdAt: '2026-04-30T00:00:00.000Z',
        email: 'manager@club.dz',
        emailVerified: true,
        id: 'user-1',
        managerName: 'Manager DZ',
        type: 'REGISTERED',
        wilaya: 'Bejaia',
        friendCode: 'TESTCODE1',
      },
    });
  });

  it('sends managers without a club to the club creation wizard', async () => {
    jest.mocked(getMyClub).mockResolvedValue({ club: null });

    render(<ClubGateScreen />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/club/create');
    });
  });

  it('sends managers with a club to the game menu after preloading data', async () => {
    jest.mocked(getMyClub).mockResolvedValue({ club: { ...clubFixture, needsInterview: false } });

    render(<ClubGateScreen />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/(tabs)');
    });
  });

  it('sends managers with an unfinished first interview back to El Heddaf', async () => {
    jest.mocked(getMyClub).mockResolvedValue({ club: { ...clubFixture, needsInterview: true } });

    render(<ClubGateScreen />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/club/interview');
    });
  });

  it('uses the DZ Football loading theme while checking the club', async () => {
    jest.mocked(getMyClub).mockResolvedValue({ club: null });

    render(<ClubGateScreen />, { wrapper: Wrapper });

    expect(screen.getByTestId('club-gate-background')).toBeTruthy();
    expect(screen.getByText('Chargement')).toBeTruthy();
  });

  it('logs out without deleting the remembered guest token when the stored session is rejected', async () => {
    jest.mocked(getMyClub).mockRejectedValue(new ApiError('Unauthorized', 401));

    render(<ClubGateScreen />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(authTokenStorage.remove).toHaveBeenCalled();
      expect(authTokenStorage.removeGuest).not.toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/login');
    });
  });

  it('falls back to a remembered guest token when a registered active token is rejected', async () => {
    jest.mocked(authTokenStorage.get).mockResolvedValue('registered-token');
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue('guest-token');
    jest.mocked(getMyClub).mockRejectedValue(new ApiError('Unauthorized', 401));

    render(<ClubGateScreen />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(authTokenStorage.remove).toHaveBeenCalled();
      expect(authTokenStorage.set).toHaveBeenCalledWith('guest-token');
      expect(authTokenStorage.removeGuest).not.toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/club-gate');
    });
  });

  it('forgets stale guest sessions when the stored token points to a deleted user', async () => {
    jest.mocked(authTokenStorage.get).mockResolvedValue('guest-token');
    jest.mocked(authTokenStorage.getGuest).mockResolvedValue('guest-token');
    jest.mocked(getCurrentUser).mockRejectedValue(new ApiError('Utilisateur introuvable.', 404));
    jest.mocked(getMyClub).mockResolvedValue({ club: null });

    render(<ClubGateScreen />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(authTokenStorage.remove).toHaveBeenCalled();
      expect(authTokenStorage.removeGuest).toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/login');
    });
    expect(getMyClub).not.toHaveBeenCalled();
  });

  it('retries the club check when the user presses retry', async () => {
    jest.mocked(getCurrentUser).mockResolvedValue({
      user: {
        createdAt: '2026-04-30T00:00:00.000Z',
        email: 'manager@club.dz',
        emailVerified: true,
        friendCode: 'TESTCODE1',
        id: 'user-1',
        managerName: 'Manager DZ',
        type: 'REGISTERED',
        wilaya: 'Bejaia',
      },
    });

    jest
      .mocked(getMyClub)
      .mockRejectedValueOnce(new ApiError('Service indisponible', 503))
      .mockResolvedValueOnce({ club: { ...clubFixture, needsInterview: false } });

    render(<ClubGateScreen />, { wrapper: Wrapper });

    const retryButton = await screen.findByRole('button', { name: 'Réessayer' });
    fireEvent.press(retryButton);

    await waitFor(() => {
      expect(jest.mocked(getMyClub)).toHaveBeenCalledTimes(2);
      expect(router.replace).toHaveBeenCalledWith('/(tabs)');
    });
  });
});
