import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getCurrentUser } from '@/features/auth/api/auth-api';
import { getMyClub } from '@/features/clubs/api/clubs-api';

import { ClubGateScreen } from './club-gate-screen';

jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
  },
}));

jest.mock('@/core/storage/auth-token-storage', () => ({
  authTokenStorage: {
    remove: jest.fn(),
    removeGuest: jest.fn(),
  },
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
}));

jest.mock('@/features/auth/api/auth-api', () => ({
  getCurrentUser: jest.fn(),
}));

describe('ClubGateScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getCurrentUser).mockResolvedValue({
      user: {
        createdAt: '2026-04-30T00:00:00.000Z',
        email: 'manager@club.dz',
        emailVerified: true,
        id: 'user-1',
        managerName: 'Manager DZ',
        type: 'REGISTERED',
        wilaya: 'Bejaia',
      },
    });
  });

  it('sends managers without a club to the club creation wizard', async () => {
    jest.mocked(getMyClub).mockResolvedValue({ club: null });

    render(<ClubGateScreen />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/club/create');
    });
  });

  it('sends managers with a club to the game menu', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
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
      },
    });

    render(<ClubGateScreen />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/(tabs)');
    });
  });

  it('sends managers with an unfinished first interview back to El Heddaf', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Oran',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'MC DZ',
        needsInterview: true,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Oran',
      },
    });

    render(<ClubGateScreen />);

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/club/interview');
    });
  });

  it('uses the DZ Football loading theme while checking the club', async () => {
    jest.mocked(getMyClub).mockResolvedValue({ club: null });

    render(<ClubGateScreen />);

    expect(screen.getByTestId('club-gate-background')).toBeTruthy();
    expect(screen.getByText('Vérification du club')).toBeTruthy();
  });

  it('logs out when the stored session is rejected', async () => {
    jest.mocked(getMyClub).mockRejectedValue(new ApiError('Unauthorized', 401));

    render(<ClubGateScreen />);

    await waitFor(() => {
      expect(authTokenStorage.remove).toHaveBeenCalled();
      expect(authTokenStorage.removeGuest).toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/login');
    });
  });

  it('forgets stale guest sessions when the stored token points to a deleted user', async () => {
    jest.mocked(getCurrentUser).mockRejectedValue(new ApiError('Utilisateur introuvable.', 404));
    jest.mocked(getMyClub).mockResolvedValue({ club: null });

    render(<ClubGateScreen />);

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
        id: 'user-1',
        managerName: 'Manager DZ',
        type: 'REGISTERED',
        wilaya: 'Bejaia',
      },
    });

    jest
      .mocked(getMyClub)
      .mockRejectedValueOnce(new ApiError('Service indisponible', 503))
      .mockResolvedValueOnce({
        club: {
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
        },
      });

    render(<ClubGateScreen />);

    const retryButton = await screen.findByRole('button', { name: 'Réessayer' });
    fireEvent.press(retryButton);

    await waitFor(() => {
      expect(jest.mocked(getMyClub)).toHaveBeenCalledTimes(2);
      expect(router.replace).toHaveBeenCalledWith('/(tabs)');
    });
  });
});
