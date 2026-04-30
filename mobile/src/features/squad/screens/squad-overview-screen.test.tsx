import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';

import { getMySquad } from '@/features/squad/api/squad-api';

import { SquadOverviewScreen } from './squad-overview-screen';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
  },
}));

jest.mock('@/features/squad/api/squad-api', () => ({
  getMySquad: jest.fn(),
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

describe('SquadOverviewScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
  });

  it('renders the full compact overview dashboard in landscape', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        buildPlayer({ displayName: 'A. Mahrez', fatigue: 21, id: 'player-1', morale: 90, overall: 82, position: 'RW', potential: 85 }),
        buildPlayer({ displayName: 'R. Amoura', id: 'player-2', overall: 79, position: 'ST', potential: 86 }),
        buildPlayer({ displayName: 'Y. Mebarki', id: 'player-3', overall: 72, position: 'GK' }),
        buildPlayer({ displayName: 'L. Belkacem', id: 'player-4', overall: 71, position: 'CB' }),
        buildPlayer({ displayName: 'I. Haddad', id: 'player-5', overall: 74, position: 'CM' }),
      ],
      teamOverall: 77,
    });

    render(<SquadOverviewScreen />, { wrapper: TestProviders });

    expect(screen.getByTestId('squad-overview-background')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('squad-overview-content').props.style)).toEqual(
      expect.objectContaining({
        flex: 1,
        height: '100%',
        overflow: 'hidden',
        width: '100%',
      }),
    );
    expect(await screen.findByText('RÉPARTITION PAR POSTE')).toBeTruthy();
    expect(screen.getAllByText('Vue d’ensemble').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Retour à l’effectif')).toBeTruthy();
    expect(screen.getByText('ÉTAT DE L’EFFECTIF')).toBeTruthy();
    expect(screen.getByText('ALERTES IMPORTANTES')).toBeTruthy();
    expect(screen.getByText('LEADERS DE L’ÉQUIPE')).toBeTruthy();
    expect(screen.getByText('QUALITÉ PAR LIGNE')).toBeTruthy();
    expect(screen.getByText('Masse salariale')).toBeTruthy();
  });

  it('returns to the squad screen from the back button', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [buildPlayer({ displayName: 'A. Mahrez', id: 'player-1', position: 'RW' })],
      teamOverall: 74,
    });

    render(<SquadOverviewScreen />, { wrapper: TestProviders });

    await screen.findByText('RÉPARTITION PAR POSTE');
    fireEvent.press(screen.getByRole('button', { name: 'Retour à l’effectif' }));

    expect(router.push).toHaveBeenCalledWith('/squad');
  });
});

function buildPlayer(overrides: {
  displayName: string;
  fatigue?: number;
  id: string;
  morale?: number;
  overall?: number;
  position: 'GK' | 'CB' | 'CM' | 'RW' | 'ST';
  potential?: number;
}) {
  return {
    age: 27,
    attributes: buildAttributes(),
    clubId: 'club-1',
    clubName: 'Bejaia FC',
    contract: {
      expiresAt: '2027-06-30T00:00:00.000Z',
      releaseClauseMinor: 8_500_000,
      salaryMinor: 120_000,
      valueMinor: 3_200_000,
    },
    displayName: overrides.displayName,
    fatigue: overrides.fatigue ?? 18,
    id: overrides.id,
    jerseyNumber: 10,
    morale: overrides.morale ?? 82,
    overall: overrides.overall ?? 74,
    personality: 'PROFESSIONAL',
    position: overrides.position,
    potential: overrides.potential ?? 78,
    preferredFoot: 'RIGHT' as const,
    status: 'AVAILABLE' as const,
  };
}

function buildAttributes() {
  return {
    agility: 62,
    crossing: 63,
    decisions: 64,
    dribbling: 65,
    finishing: 66,
    handling: 45,
    heading: 67,
    leadership: 68,
    pace: 69,
    passing: 70,
    positioning: 71,
    reflexes: 46,
    setPieces: 72,
    stamina: 73,
    strength: 74,
    tackling: 75,
    technique: 76,
    vision: 77,
    workRate: 78,
  };
}
