import { render, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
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
  },
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
}));

describe('ClubGateScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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

  it('logs out when the stored session is rejected', async () => {
    jest.mocked(getMyClub).mockRejectedValue(new ApiError('Unauthorized', 401));

    render(<ClubGateScreen />);

    await waitFor(() => {
      expect(authTokenStorage.remove).toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/login');
    });
  });
});
