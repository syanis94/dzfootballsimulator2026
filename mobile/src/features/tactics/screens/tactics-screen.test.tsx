import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';

import { getMyPlayerRoles } from '@/features/squad/api/squad-api';
import { getMyTactic, saveMyTactic, type Tactic } from '@/features/tactics/api/tactics-api';

import { getTacticFormationSlots, movePlayerToSlot, TacticsScreen } from './tactics-screen';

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
    expect(screen.getByText('Adam Ounas')).toBeTruthy();
    expect(screen.getByText('71')).toBeTruthy();
    expect(screen.queryByText('GEN 71')).toBeNull();
    expect(screen.getByText('Mentalité')).toBeTruthy();
    expect(screen.getAllByText('Pressing').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Tempo')).toBeTruthy();
    expect(screen.getByText('Largeur')).toBeTruthy();
    expect(screen.getByText('Ligne défensive')).toBeTruthy();
    expect(screen.getByText('Style de passes')).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Changer formation' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Sauvegarder tactique' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: 'Joueur Mahrez' })).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getByText('84')).toBeTruthy();
    expect(screen.queryByText('GEN 84')).toBeNull();
    expect(screen.getByText('AD')).toBeTruthy();
  });

  it('keeps role badges attached to the shirt layer', async () => {
    jest.mocked(getMyPlayerRoles).mockResolvedValue({
      roles: {
        captainId: 'player-rw',
        clubId: 'club-1',
        leftCornerTakerId: null,
        longFreeKickTakerId: null,
        penaltyTakerId: 'player-rw',
        rightCornerTakerId: null,
        shortFreeKickTakerId: null,
      },
    });
    jest.mocked(getMyTactic).mockResolvedValue({ tactic: tacticFixture });

    render(<TacticsScreen />, { wrapper: TestProviders });

    expect(await screen.findByTestId('role-badges-player-rw')).toBeTruthy();
  });

  it('uses spacious slot layouts for dense three and five defender formations', () => {
    expect(getMinimumSlotDistance(getTacticFormationSlots('THREE_FIVE_TWO'))).toBeGreaterThanOrEqual(18);
    expect(getMinimumSlotDistance(getTacticFormationSlots('FIVE_THREE_TWO'))).toBeGreaterThanOrEqual(18);
  });

  it('opens a complete player sheet with attribute graphics from a substitute', async () => {
    jest.mocked(getMyTactic).mockResolvedValue({ tactic: tacticFixture });

    render(<TacticsScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Remplaçant Adam Ounas' }));

    expect(screen.getByText('Fiche joueur')).toBeTruthy();
    expect(screen.getByText('ATTRIBUTS COMPLETS')).toBeTruthy();
    expect(screen.getAllByText('Technique').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Dribbles')).toBeTruthy();
    expect(screen.getByText('Passes')).toBeTruthy();
    expect(screen.getByText('Finition')).toBeTruthy();
    expect(screen.getByText('Centres')).toBeTruthy();
    expect(screen.getByText('Réflexes')).toBeTruthy();
  });

  it('moves a bench player into a slot and frees the previous starter', () => {
    const updated = movePlayerToSlot(
      tacticFixture,
      { playerId: 'player-sub', type: 'bench' },
      'RW',
    );

    const rightWing = updated.slots.find((slot) => slot.slotKey === 'RW');

    expect(rightWing?.playerId).toBe('player-sub');
    expect(rightWing?.player?.displayName).toBe('Adam Ounas');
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
      { attributes: buildAttributes(), displayName: 'Y. Mebarki', id: 'player-gk', jerseyNumber: 1, overall: 76, position: 'GK' },
      { attributes: buildAttributes(), displayName: 'Belaïli', id: 'player-lw', jerseyNumber: 10, overall: 78, position: 'LW' },
      { attributes: buildAttributes(), displayName: 'Amoura', id: 'player-st', jerseyNumber: 9, overall: 77, position: 'ST' },
      { attributes: buildAttributes({ crossing: 86, dribbling: 88, overall: 84, passing: 85, technique: 88 }), displayName: 'Mahrez', id: 'player-rw', jerseyNumber: 7, overall: 84, position: 'RW' },
      {
        age: 28,
        attributes: buildAttributes({
          agility: 77,
          crossing: 72,
          dribbling: 76,
          finishing: 69,
          pace: 78,
          passing: 70,
          reflexes: 44,
          technique: 74,
        }),
        displayName: 'Adam Ounas',
        fatigue: 11,
        id: 'player-sub',
        jerseyNumber: 16,
        morale: 68,
        overall: 71,
        personality: 'PROMISING',
        position: 'LW',
        potential: 76,
        status: 'AVAILABLE',
      },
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
      player: { attributes: buildAttributes(), displayName: 'Y. Mebarki', id: 'player-gk', jerseyNumber: 1, overall: 76, position: 'GK' },
      playerId: 'player-gk',
      position: 'GK',
      slotKey: 'GK',
      sortOrder: 1,
      x: 50,
      y: 91,
    },
    {
      player: { attributes: buildAttributes(), displayName: 'Belaïli', id: 'player-lw', jerseyNumber: 10, overall: 78, position: 'LW' },
      playerId: 'player-lw',
      position: 'LW',
      slotKey: 'LW',
      sortOrder: 9,
      x: 25,
      y: 24,
    },
    {
      player: { attributes: buildAttributes(), displayName: 'Amoura', id: 'player-st', jerseyNumber: 9, overall: 77, position: 'ST' },
      playerId: 'player-st',
      position: 'ST',
      slotKey: 'ST',
      sortOrder: 10,
      x: 50,
      y: 18,
    },
    {
      player: { attributes: buildAttributes({ crossing: 86, dribbling: 88, overall: 84, passing: 85, technique: 88 }), displayName: 'Mahrez', id: 'player-rw', jerseyNumber: 7, overall: 84, position: 'RW' },
      playerId: 'player-rw',
      position: 'RW',
      slotKey: 'RW',
      sortOrder: 11,
      x: 75,
      y: 24,
    },
  ],
};

function buildAttributes(overrides: Partial<NonNullable<Tactic['club']['players'][number]['attributes']>> & { overall?: number } = {}) {
  const base = overrides.overall ?? 70;
  return {
    agility: base,
    crossing: base,
    decisions: base,
    dribbling: base,
    finishing: base,
    handling: base,
    heading: base,
    leadership: base,
    pace: base,
    passing: base,
    positioning: base,
    reflexes: base,
    setPieces: base,
    stamina: base,
    strength: base,
    tackling: base,
    technique: base,
    vision: base,
    workRate: base,
    ...overrides,
  };
}

function getMinimumSlotDistance(slots: ReturnType<typeof getTacticFormationSlots>) {
  let minimum = Number.POSITIVE_INFINITY;
  slots.forEach((left, leftIndex) => {
    slots.slice(leftIndex + 1).forEach((right) => {
      minimum = Math.min(minimum, Math.hypot(left.x - right.x, left.y - right.y));
    });
  });
  return minimum;
}
