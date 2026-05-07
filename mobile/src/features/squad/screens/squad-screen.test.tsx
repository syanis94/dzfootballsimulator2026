import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';

import {
  getMyPlayerRoles,
  getMySquad,
  listPlayerForTransfer,
  releasePlayerFromSquad,
  updateMyPlayerRoles,
  updatePlayerProfile,
} from '@/features/squad/api/squad-api';
import { GAME_TAB_BAR_RESERVED_SPACE } from '@/shared/navigation/tab-bar-metrics';

import { SquadScreen } from './squad-screen';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
  },
}));

jest.mock('@/features/squad/api/squad-api', () => ({
  getMyPlayerRoles: jest.fn(),
  getMySquad: jest.fn(),
  listPlayerForTransfer: jest.fn(),
  releasePlayerFromSquad: jest.fn(),
  updateMyPlayerRoles: jest.fn(),
  updatePlayerProfile: jest.fn(),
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

describe('SquadScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getMyPlayerRoles).mockResolvedValue({
      roles: {
        captainId: null,
        clubId: 'club-1',
        leftCornerTakerId: null,
        longFreeKickTakerId: null,
        penaltyTakerId: null,
        rightCornerTakerId: null,
        shortFreeKickTakerId: null,
      },
    });
    jest.mocked(updateMyPlayerRoles).mockResolvedValue({
      roles: {
        captainId: null,
        clubId: 'club-1',
        leftCornerTakerId: null,
        longFreeKickTakerId: null,
        penaltyTakerId: null,
        rightCornerTakerId: null,
        shortFreeKickTakerId: null,
      },
    });
    jest.mocked(updatePlayerProfile).mockResolvedValue({
      player: buildPlayer({ displayName: 'Karim Mansouri', id: 'player-1', position: 'CM' }),
    });
    jest.mocked(listPlayerForTransfer).mockResolvedValue({
      player: {
        ...buildPlayer({ displayName: 'Karim Mansouri', id: 'player-1', position: 'CM' }),
        isTransferListed: true,
        askingPriceMinor: 2_400_000,
        transferListedAt: '2026-05-06T10:00:00.000Z',
      },
    });
    jest.mocked(releasePlayerFromSquad).mockResolvedValue({
      playerId: 'player-1',
    });
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.spyOn(ReactNative.Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      const confirmButton = buttons?.find((button) => button.style !== 'cancel');
      confirmButton?.onPress?.();
    });
  });

  it('renders a landscape football HUD with roster table and player sheet', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        {
          age: 22,
          attributes: buildAttributes({
            decisions: 58,
            handling: 33,
            leadership: 81,
            reflexes: 44,
            technique: 77,
            workRate: 69,
          }),
          clubId: 'club-1',
          clubName: 'DZ United',
          contract: {
            expiresAt: '2028-06-30T00:00:00.000Z',
            releaseClauseMinor: 150000000,
            salaryMinor: 1200000,
            valueMinor: 80000000,
          },
          displayName: 'Karim Mansouri',
          fatigue: 12,
          id: 'player-1',
          jerseyNumber: 8,
          morale: 74,
          overall: 64,
          personality: 'LEADER',
          position: 'CM',
          potential: 72,
          preferredFoot: 'LEFT',
          status: 'AVAILABLE',
        },
      ],
      teamOverall: 64,
    });

    render(<SquadScreen />, { wrapper: TestProviders });

    expect(screen.getByTestId('squad-background')).toBeTruthy();
    const squadContent = screen.getByTestId('squad-content');
    expect(squadContent.props.contentContainerStyle).toBeUndefined();
    expect(StyleSheet.flatten(squadContent.props.style)).toEqual(
      expect.objectContaining({
        flex: 1,
        overflow: 'hidden',
        width: '100%',
      }),
    );
    expect(StyleSheet.flatten(squadContent.props.style)?.paddingBottom).toBeGreaterThanOrEqual(
      GAME_TAB_BAR_RESERVED_SPACE - 10,
    );

    expect(await screen.findByText('DZ United')).toBeTruthy();
    expect(screen.getByText(/GEN équipe 64/)).toBeTruthy();
    expect(screen.getByText('Effectif')).toBeTruthy();
    expect(screen.getByText('Modifier tactique')).toBeTruthy();
    expect(screen.getByText('Rôles des joueurs')).toBeTruthy();
    expect(screen.getByText('Vue d’ensemble')).toBeTruthy();
    expect(screen.getByText('Tous')).toBeTruthy();
    expect(screen.getByText('Poste: Tous')).toBeTruthy();
    expect(screen.getByText('Statut: Tous')).toBeTruthy();
    expect(screen.getByText('Défaut')).toBeTruthy();
    expect(screen.getAllByText('Disponible').length).toBeGreaterThanOrEqual(1);

    expect(screen.getByText('JOUEUR')).toBeTruthy();
    expect(screen.getByText('RÔLE')).toBeTruthy();
    expect(screen.getByText('GÉN')).toBeTruthy();
    expect(screen.getByText('ÂGE')).toBeTruthy();
    expect(screen.getByText('MORAL')).toBeTruthy();
    expect(screen.getByText('FATIGUE')).toBeTruthy();
    expect(screen.getByText('SALAIRE')).toBeTruthy();
    expect(screen.getByText('STATUT')).toBeTruthy();

    expect(screen.getByText('Karim Mansouri')).toBeTruthy();
    expect(screen.getAllByText('MC').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId('squad-player-role-cell-player-1')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('squad-player-role-cell-player-1').props.style)).toEqual(
      expect.objectContaining({
        width: 22,
      }),
    );
    expect(StyleSheet.flatten(screen.getByTestId('squad-player-name-cell-player-1').props.style)).toEqual(
      expect.objectContaining({
        flex: 1,
        minWidth: 0,
      }),
    );
    expect(screen.getAllByText('64').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('74%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('12%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('1 200 000 DZD').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('ATTRIBUTS CLÉS')).toBeTruthy();
    expect(screen.getByText('Pied fort')).toBeTruthy();
    expect(screen.getByText('Gauche')).toBeTruthy();
    expect(screen.getByText('Personnalité')).toBeTruthy();
    expect(screen.getByText('Leader')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('preferred-foot-left').props.style)).toEqual(
      expect.objectContaining({
        borderColor: '#8DEB2F',
      }),
    );
    expect(screen.getAllByText('Technique').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Physique')).toBeTruthy();
    expect(screen.getByText('Mental')).toBeTruthy();
    expect(screen.getByText('Gardien')).toBeTruthy();
    expect(screen.getByText('Décisions')).toBeTruthy();
    expect(screen.getByText('Activité')).toBeTruthy();
    expect(screen.getAllByText('77').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('33').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: 'Entrainer le joueur' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Libérer le joueur Karim Mansouri' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Vendre le joueur Karim Mansouri' })).toBeTruthy();
  });

  it('opens the squad overview from the overview button', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        buildPlayer({ displayName: 'Yacine Haddad', id: 'player-gk', position: 'GK' }),
      ],
      teamOverall: 62,
    });

    render(<SquadScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Vue d’ensemble' }));

    expect(router.push).toHaveBeenCalledWith('/squad-overview');
  });

  it('opens the tactic editor from the tactic button', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        buildPlayer({ displayName: 'Yacine Haddad', id: 'player-gk', position: 'GK' }),
      ],
      teamOverall: 62,
    });

    render(<SquadScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Modifier tactique' }));

    expect(router.push).toHaveBeenCalledWith('/tactics');
  });

  it('routes renewals to the contract office and applies sell or release actions', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        buildPlayer({ displayName: 'Karim Mansouri', id: 'player-1', position: 'CM' }),
      ],
      teamOverall: 62,
    });

    render(<SquadScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Karim Mansouri')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Renouveler contrat Karim Mansouri' }));
    expect(router.push).toHaveBeenCalledWith({
      params: { playerId: 'player-1' },
      pathname: '/club/manager-office/contracts',
    });

    fireEvent.press(screen.getByRole('button', { name: 'Vendre le joueur Karim Mansouri' }));
    await waitFor(() => {
      expect(listPlayerForTransfer).toHaveBeenCalledWith('player-1', {
        askingPriceMinor: 80_000_000,
      });
    });

    fireEvent.press(screen.getByRole('button', { name: 'Libérer le joueur Karim Mansouri' }));
    await waitFor(() => {
      expect(releasePlayerFromSquad).toHaveBeenCalledWith('player-1');
    });
  });

  it('renders an empty state in French', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [],
      teamOverall: 0,
    });

    render(<SquadScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Aucun joueur dans cet effectif.')).toBeTruthy();
  });

  it('groups the whole squad into compact roster sections', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        buildPlayer({ displayName: 'Yanis Saidi', id: 'player-gk', position: 'GK' }),
        buildPlayer({ displayName: 'Nassim Belkacem', id: 'player-def', position: 'CB' }),
        buildPlayer({ displayName: 'Karim Bensaid', id: 'player-mid', position: 'CM' }),
        buildPlayer({ displayName: 'Sofiane Rahmani', id: 'player-att', position: 'ST' }),
      ],
      teamOverall: 62,
    });

    render(<SquadScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('GARDIENS')).toBeTruthy();
    expect(screen.getByText('DÉFENSEURS')).toBeTruthy();
    expect(screen.getByText('MILIEUX')).toBeTruthy();
    expect(screen.getByText('ATTAQUANTS')).toBeTruthy();
    expect(screen.getAllByText('Yanis Saidi').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Nassim Belkacem').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Karim Bensaid').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Sofiane Rahmani').length).toBeGreaterThanOrEqual(1);
  });

  it('keeps the roster readable on phone landscape instead of squeezing it behind the player sheet', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        buildPlayer({ displayName: 'Yacine Haddad', id: 'player-gk', position: 'GK' }),
        buildPlayer({ displayName: 'Nassim Belkacem', id: 'player-def', position: 'CB' }),
        buildPlayer({ displayName: 'Karim Bensaid', id: 'player-mid', position: 'CM' }),
        buildPlayer({ displayName: 'Sofiane Rahmani', id: 'player-att', position: 'ST' }),
      ],
      teamOverall: 62,
    });

    render(<SquadScreen />, { wrapper: TestProviders });

    expect(await screen.findByTestId('squad-workspace')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('squad-workspace').props.style)).toEqual(
      expect.objectContaining({
        alignItems: 'stretch',
        flex: 1,
        flexDirection: 'row',
        minHeight: 0,
        overflow: 'hidden',
      }),
    );
    expect(StyleSheet.flatten(screen.getByTestId('squad-roster-panel').props.style)).toEqual(
      expect.objectContaining({
        flex: 0.5,
        minWidth: 0,
      }),
    );
    expect(StyleSheet.flatten(screen.getByTestId('squad-detail-panel').props.style)).toEqual(
      expect.objectContaining({
        flex: 0.5,
        minWidth: 0,
      }),
    );
    expect(screen.getByTestId('squad-players-scroll').props.nestedScrollEnabled).toBe(true);
    expect(screen.getByTestId('squad-detail-scroll').props.nestedScrollEnabled).toBe(true);
    expect(screen.getByTestId('squad-attributes-section')).toBeTruthy();
    expect(screen.getByTestId('squad-contract-section')).toBeTruthy();
  });
});

function buildPlayer(overrides: {
  displayName: string;
  id: string;
  position: 'GK' | 'CB' | 'CM' | 'ST';
}) {
  return {
    age: 24,
    attributes: buildAttributes(),
    clubId: 'club-1',
    clubName: 'DZ United',
    contract: {
      expiresAt: '2028-06-30T00:00:00.000Z',
      releaseClauseMinor: 150000000,
      salaryMinor: 900000,
      valueMinor: 80000000,
    },
    displayName: overrides.displayName,
    fatigue: 10,
    id: overrides.id,
    jerseyNumber: 8,
    morale: 70,
    overall: 62,
    personality: 'PROFESSIONAL',
    position: overrides.position,
    potential: 71,
    preferredFoot: 'RIGHT' as const,
    status: 'AVAILABLE' as const,
  };
}

function buildAttributes(overrides: Partial<Record<string, number>> = {}) {
  return {
    agility: 61,
    crossing: 62,
    decisions: 63,
    dribbling: 64,
    finishing: 65,
    handling: 36,
    heading: 66,
    leadership: 67,
    pace: 68,
    passing: 69,
    positioning: 70,
    reflexes: 37,
    setPieces: 71,
    stamina: 72,
    strength: 73,
    tackling: 74,
    technique: 75,
    vision: 76,
    workRate: 77,
    ...overrides,
  };
}
