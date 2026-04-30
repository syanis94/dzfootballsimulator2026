import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';

import { getMySeason } from '@/features/competitions/api/competitions-api';

import { StandingsScreen } from './standings-screen';

jest.mock('@/features/competitions/api/competitions-api', () => ({
  getMySeason: jest.fn(),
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

describe('StandingsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.mocked(getMySeason).mockResolvedValue({
      currentMatchday: 18,
      division: {
        clubCount: 14,
        code: 'dz-d1-2026',
        id: 'division-1',
        level: 'D1',
        name: 'Nationale 1',
      },
      nextMatch: null,
      scheduledMatches: [],
      season: {
        code: 'season-2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings: [
        {
          clubId: 'club-1',
          clubName: 'Alger United',
          drawn: 4,
          goalDifference: 15,
          goalsAgainst: 13,
          goalsFor: 28,
          lost: 2,
          played: 18,
          points: 40,
          position: 1,
          won: 12,
        },
        {
          clubId: 'club-2',
          clubName: 'JS Kabylie',
          drawn: 4,
          goalDifference: 16,
          goalsAgainst: 14,
          goalsFor: 30,
          lost: 3,
          played: 18,
          points: 37,
          position: 2,
          won: 11,
        },
      ],
    });
  });

  it('renders the full standings dashboard layout', async () => {
    render(<StandingsScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Classements')).toBeTruthy();
    expect(screen.getAllByText('Nationale 1').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Saison 2026')).toBeTruthy();
    expect(screen.getByText('Journée 18')).toBeTruthy();
    expect(screen.getByText("Dernière mise à jour : Aujourd'hui, 09:30")).toBeTruthy();
    expect(await screen.findByText('Classement')).toBeTruthy();
    expect(screen.getByText('Meilleurs buteurs')).toBeTruthy();
    expect(screen.getByText('Meilleurs passeurs')).toBeTruthy();
    expect(screen.getByText('Cartons jaunes')).toBeTruthy();
    expect(screen.getByText('Cartons rouges')).toBeTruthy();
    expect(screen.getByText('Meilleure note')).toBeTruthy();
    expect(screen.getByText('Hommes du match')).toBeTruthy();
    expect(screen.getAllByText('Alger United').length).toBeGreaterThan(0);
    expect(screen.getAllByText('JS Kabylie').length).toBeGreaterThan(0);

    const contentStyle = StyleSheet.flatten(screen.getByTestId('standings-content').props.style);
    expect(contentStyle).toEqual(
      expect.objectContaining({
        height: '100%',
        overflow: 'hidden',
        width: '100%',
      }),
    );
    expect(StyleSheet.flatten(screen.getByTestId('standings-main-grid').props.style)).toEqual(
      expect.objectContaining({
        flex: 1,
        flexDirection: 'row',
      }),
    );
  });
});
