import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';

import { getMyClub } from '@/features/clubs/api/clubs-api';

import ClubTabScreen from '../../../app/(tabs)/club';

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

describe('ClubTabScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
  });

  it('shows the real team overall from the club payload', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away',
        city: 'Bejaia',
        crestId: 'crest',
        homeKitId: 'home',
        id: 'club-1',
        name: 'Bejaia FC',
        needsInterview: false,
        squadAverageOverall: 61,
        stadiumName: 'Stade de Bejaia',
        teamOverall: 63,
        ultrasName: 'Ultras',
        wilaya: 'Bejaia',
      },
    });

    render(<ClubTabScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Bejaia FC')).toBeTruthy();
    expect(screen.getByText('GEN équipe 63')).toBeTruthy();
  });
});
