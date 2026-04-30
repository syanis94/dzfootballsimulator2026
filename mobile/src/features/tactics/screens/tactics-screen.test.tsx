import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react-native';
import { type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';

import { getMyPlayerRoles } from '@/features/squad/api/squad-api';
import { getMyTactic, saveMyTactic, type Tactic } from '@/features/tactics/api/tactics-api';

import { movePlayerToSlot, TacticsScreen } from './tactics-screen';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
  },
}));

jest.mock('@/features/tactics/api/tactics-api', () => ({
  getMyTactic: jest.fn(),
  saveMyTactic: jest.fn(),
}));

jest.mock('@/features/squad/api/squad-api', () => ({
  getMyPlayerRoles: jest.fn(),
}));

let queryClient: QueryClient;

function TestProviders({ children }: PropsWithChildren) {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        gcTime: 0,
        retry: false,
      },
    },
  });

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('TacticsScreen', () => {
  afterEach(() => {
    cleanup();
    queryClient?.clear();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.mocked(saveMyTactic).mockResolvedValue({ tactic: tacticFixture });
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
  });

  it('renders a compact landscape tactic board with controls', async () => {
    jest.mocked(getMyTactic).mockResolvedValue({ tactic: tacticFixture });

    render(<TacticsScreen />, { wrapper: TestProviders });

    expect(await screen.findByTestId('tactics-pitch')).toBeTruthy();
    expect(screen.getByText('Tactique')).toBeTruthy();
    expect(screen.getByText(/GEN équipe 63/)).toBeTruthy();
    expect(screen.getByText('Formation')).toBeTruthy();
    expect(screen.getAllByText('4-3-3').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Consignes collectives')).toBeTruthy();
    expect(screen.queryByText('Consignes individuelles')).toBeNull();
    expect(screen.getByText('Remplaçants')).toBeTruthy();
    expect(screen.getByText('Mentalité')).toBeTruthy();
    expect(screen.getAllByText('Pressing').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Tempo')).toBeTruthy();
    expect(screen.getByText('Largeur')).toBeTruthy();
    expect(screen.getByText('Ligne défensive')).toBeTruthy();
    expect(screen.getByText('Style de passes')).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Changer formation' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Sauvegarder tactique' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: 'Joueur Mahrez' })).toBeTruthy();
  });

  it('moves a bench player into a slot and frees the previous starter', () => {
    const updated = movePlayerToSlot(
      tacticFixture,
      { playerId: 'player-sub', type: 'bench' },
      'RW',
    );

    const rightWing = updated.slots.find((slot) => slot.slotKey === 'RW');

    expect(rightWing?.playerId).toBe('player-sub');
    expect(rightWing?.player?.displayName).toBe('Ounas');
    expect(updated.slots.some((slot) => slot.playerId === 'player-rw')).toBe(false);
  });

  it('swaps two starters when a player is dropped on another slot', () => {
    const updated = movePlayerToSlot(
      tacticFixture,
      { playerId: 'player-rw', slotKey: 'RW', type: 'slot' },
      'ST',
    );

    const striker = updated.slots.find((slot) => slot.slotKey === 'ST');
    const rightWing = updated.slots.find((slot) => slot.slotKey === 'RW');

    expect(striker?.playerId).toBe('player-rw');
    expect(striker?.player?.displayName).toBe('Mahrez');
    expect(rightWing?.playerId).toBe('player-st');
    expect(rightWing?.player?.displayName).toBe('Amoura');
  });
});

const tacticFixture: Tactic = {
  club: {
    id: 'club-1',
    name: 'Bejaia FC',
    teamOverall: 63,
    players: [
      { displayName: 'Y. Mebarki', id: 'player-gk', jerseyNumber: 1, position: 'GK' },
      { displayName: 'Belaïli', id: 'player-lw', jerseyNumber: 10, position: 'LW' },
      { displayName: 'Amoura', id: 'player-st', jerseyNumber: 9, position: 'ST' },
      { displayName: 'Mahrez', id: 'player-rw', jerseyNumber: 7, position: 'RW' },
      { displayName: 'Ounas', id: 'player-sub', jerseyNumber: 16, position: 'LW' },
    ],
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
  instructions: [
    {
      marking: 'NORMAL',
      passes: 'RISKY',
      playerId: 'player-rw',
      pressing: 'INTENSE',
      runs: 'YES',
      shooting: 'FREQUENT',
      support: 'ATTACK',
    },
  ],
  slots: [
    {
      player: { displayName: 'Y. Mebarki', id: 'player-gk', jerseyNumber: 1, position: 'GK' },
      playerId: 'player-gk',
      position: 'GK',
      slotKey: 'GK',
      sortOrder: 1,
      x: 50,
      y: 91,
    },
    {
      player: { displayName: 'Belaïli', id: 'player-lw', jerseyNumber: 10, position: 'LW' },
      playerId: 'player-lw',
      position: 'LW',
      slotKey: 'LW',
      sortOrder: 9,
      x: 25,
      y: 24,
    },
    {
      player: { displayName: 'Amoura', id: 'player-st', jerseyNumber: 9, position: 'ST' },
      playerId: 'player-st',
      position: 'ST',
      slotKey: 'ST',
      sortOrder: 10,
      x: 50,
      y: 18,
    },
    {
      player: { displayName: 'Mahrez', id: 'player-rw', jerseyNumber: 7, position: 'RW' },
      playerId: 'player-rw',
      position: 'RW',
      slotKey: 'RW',
      sortOrder: 11,
      x: 75,
      y: 24,
    },
  ],
};
