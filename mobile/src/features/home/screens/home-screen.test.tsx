import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';

import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMySeason } from '@/features/competitions/api/competitions-api';
import { getMyTactic } from '@/features/tactics/api/tactics-api';
import { GAME_TAB_BAR_RESERVED_SPACE } from '@/shared/navigation/tab-bar-metrics';

import { HomeScreen } from './home-screen';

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

jest.mock('@/features/competitions/api/competitions-api', () => ({
  getMySeason: jest.fn(),
}));

jest.mock('@/features/tactics/api/tactics-api', () => ({
  getMyTactic: jest.fn(),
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

const scheduledMatches = Array.from({ length: 26 }, (_, index) => {
  const matchday = index + 1;
  const opponent = `Club ${matchday + 1}`;
  return {
    awayClubName: matchday % 2 === 0 ? 'DZ United' : opponent,
    homeClubName: matchday % 2 === 0 ? opponent : 'DZ United',
    id: `fixture-${matchday}`,
    matchday,
  };
});

const standings = Array.from({ length: 14 }, (_, index) => ({
  clubId: index === 3 ? 'club-1' : `club-${index + 2}`,
  clubName: index === 3 ? 'DZ United' : `Club ${index + 1}`,
  drawn: index % 2,
  goalDifference: 18 - index,
  goalsAgainst: 10 + index,
  goalsFor: 28 - index,
  lost: Math.floor(index / 5),
  played: 9,
  points: 32 - index,
  position: index + 1,
  won: 8 - Math.min(index, 6),
}));

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.mocked(getMySeason).mockResolvedValue({
      currentMatchday: 1,
      division: {
        clubCount: 14,
        code: 'dz-d1-2026',
        id: 'division-1',
        level: 'D1',
        name: 'Division DZ 1',
      },
      nextMatch: scheduledMatches[0],
      scheduledMatches,
      season: {
        code: 'season-2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings,
    });
    jest.mocked(getMyTactic).mockResolvedValue({
      tactic: {
        club: {
          id: 'club-1',
          name: 'DZ United',
          players: [],
          teamOverall: 77,
        },
        collective: {
          defensiveLine: 'MEDIUM',
          mentality: 'BALANCED',
          passingStyle: 'SHORT',
          pressing: 'HIGH',
          tempo: 'NORMAL',
          width: 'WIDE',
        },
        formation: 'FOUR_THREE_THREE',
        id: 'tactic-1',
        instructions: [],
        slots: [],
      },
    });
  });

  it('renders the game menu for the created club', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    expect(screen.getByTestId('home-background')).toBeTruthy();
    const dashboardContent = screen.getByTestId('home-dashboard-content');
    expect(dashboardContent.props.contentContainerStyle).toBeUndefined();
    expect(StyleSheet.flatten(dashboardContent.props.style)).toEqual(
      expect.objectContaining({
        height: '100%',
        overflow: 'hidden',
        width: '100%',
      }),
    );
    expect(StyleSheet.flatten(dashboardContent.props.style)?.paddingBottom).toBeGreaterThanOrEqual(
      GAME_TAB_BAR_RESERVED_SPACE - 16,
    );
    expect(screen.getByText('Accueil')).toBeTruthy();
    expect((await screen.findAllByText('DZ United')).length).toBeGreaterThan(0);
    expect(screen.getByTestId('home-main-grid')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('home-main-grid').props.style)).toEqual(
      expect.objectContaining({
        alignItems: 'stretch',
        flex: 1,
      }),
    );
    expect(screen.getAllByText('Stade DZ').length).toBeGreaterThan(0);
    expect(screen.getByText('Prochain match')).toBeTruthy();
    expect(screen.getByText('Raccourcis')).toBeTruthy();
    expect(screen.getByText('Calendrier')).toBeTruthy();
    expect(screen.getByText('Actualités')).toBeTruthy();
    expect(screen.queryByText('Résumé effectif')).toBeNull();
    expect(await screen.findByText('Note XI')).toBeTruthy();
    expect(await screen.findByText('77')).toBeTruthy();
    expect(screen.getByText(/Saison 2026/)).toBeTruthy();
    expect(screen.getAllByText('Division DZ 1').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Journée/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('DZ United - Club 2').length).toBeGreaterThan(0);
    expect(screen.getByTestId('home-ranking-scroll')).toBeTruthy();
    expect(screen.getByText('Club 14')).toBeTruthy();
    expect(screen.getByTestId('home-calendar-scroll')).toBeTruthy();
    expect(screen.getByText('Jour 1')).toBeTruthy();
    expect(screen.getByText('Jour 14')).toBeTruthy();
    expect(screen.getByText('Jour 16')).toBeTruthy();
    expect(screen.getByText('Jour 17')).toBeTruthy();
    expect(screen.getByText('Jour 39')).toBeTruthy();
    expect(screen.getByText('Journée 26')).toBeTruthy();
    expect(screen.getAllByText('Vacances')).toHaveLength(13);
    expect(screen.getAllByText('Recrutement ouvert')).toHaveLength(13);
    expect(screen.getAllByText('Programmé').length).toBeGreaterThan(0);
  });

  it('keeps the disconnect action accessible from the compact dashboard', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });
    jest.mocked(authTokenStorage.remove).mockResolvedValue(undefined);

    render(<HomeScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Déconnexion' }));

    await waitFor(() => {
      expect(authTokenStorage.remove).toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/login');
    });
  });
});
