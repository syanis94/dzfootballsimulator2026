import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import {
  createClub,
  getClubSetupCatalog,
  type ClubSetupCatalog,
} from '@/features/clubs/api/clubs-api';
import { ClubCreationScreen } from './club-creation-screen';

jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
  },
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  createClub: jest.fn(),
  getClubSetupCatalog: jest.fn(),
}));

jest.mock('@/shared/layout/orientation-layout', () => ({
  useViewportLayout: () => ({
    horizontalPadding: 28,
    isLandscape: true,
    maxContentWidth: 1120,
    prefersTwoColumn: true,
    verticalPadding: 14,
  }),
}));

const catalog: ClubSetupCatalog = {
  awayKits: [
    { accent: '#8DFF1A', id: 'away-01', name: 'Maillot 11', primary: '#07121F', thumbnailUrl: 'https://cdn.test/thumbs/maillot11.png', url: 'https://cdn.test/maillot11.png' },
  ],
  crests: [
    { accent: '#8DFF1A', id: 'crest-01', name: 'Logo 01', primary: '#07121F', thumbnailUrl: 'https://cdn.test/thumbs/logo1.png', url: 'https://cdn.test/logo1.png' },
  ],
  homeKits: [
    { accent: '#8DFF1A', id: 'home-01', name: 'Maillot 01', primary: '#07121F', thumbnailUrl: 'https://cdn.test/thumbs/maillot1.png', url: 'https://cdn.test/maillot1.png' },
  ],
  wilayas: [
    {
      cities: ['Akbou', 'Sidi Aïch'],
      code: '06',
      division: {
        code: 'wilaya-06-2026-g1',
        name: 'Ligue Wilaya Béjaïa — Groupe 1',
      },
      name: 'Béjaïa',
      regionName: 'Nord-Centre',
      sector: 'NORD',
    },
    {
      cities: ['Tamanrasset', 'Abalessa'],
      code: '11',
      division: {
        code: 'wilaya-11-2026-g1',
        name: 'Ligue Wilaya Tamanrasset — Groupe 1',
      },
      name: 'Tamanrasset',
      regionName: 'Sud',
      sector: 'SUD',
    },
  ],
};

let testQueryClient: QueryClient | null = null;

function TestProviders({ children }: { children: ReactNode }) {
  testQueryClient = new QueryClient({
    defaultOptions: {
      mutations: {
        gcTime: 0,
      },
      queries: {
        gcTime: 0,
        retry: false,
      },
    },
  });

  return <QueryClientProvider client={testQueryClient}>{children}</QueryClientProvider>;
}

describe('ClubCreationScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getClubSetupCatalog).mockResolvedValue(catalog);
    jest.mocked(createClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Akbou',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'JS Akbou',
        needsInterview: true,
        stadiumName: 'Stade Akbou',
        ultrasName: 'Ultras Akbou',
        wilaya: 'Béjaïa',
      },
    });
  });

  afterEach(() => {
    testQueryClient?.clear();
    testQueryClient = null;
  });

  it('starts the multi-step club creation with identity fields and logout', () => {
    render(<ClubCreationScreen />, { wrapper: TestProviders });

    expect(screen.getByTestId('club-create-background')).toBeTruthy();
    expect(screen.getByTestId('club-create-fixed-layout')).toBeTruthy();
    expect(screen.getByText('Création du club')).toBeTruthy();
    expect(screen.getByText('Étape 1 sur 6')).toBeTruthy();
    expect(screen.getByLabelText('Nom du club')).toBeTruthy();
    expect(screen.getByLabelText('Nom du stade')).toBeTruthy();
    expect(screen.getByLabelText('Nom des ultras')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeTruthy();
  });

  it('keeps the first step compact on landscape Android screens', () => {
    render(<ClubCreationScreen />, { wrapper: TestProviders });

    const panelStyle = StyleSheet.flatten(screen.getByTestId('club-create-panel').props.style);
    const nameFieldStyle = StyleSheet.flatten(
      screen.getByTestId('club-create-field-Nom du club').props.style,
    );

    expect(panelStyle.maxWidth).toBeLessThanOrEqual(460);
    expect(panelStyle.padding).toBeLessThanOrEqual(10);
    expect(nameFieldStyle.minHeight).toBeLessThanOrEqual(36);
    expect(screen.getByTestId('club-create-step-scroll')).toBeTruthy();
  });

  it('loads the complete backend wilaya catalog instead of the old hardcoded list', async () => {
    render(<ClubCreationScreen />, { wrapper: TestProviders });

    fireEvent.changeText(screen.getByLabelText('Nom du club'), 'JS Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom du stade'), 'Stade Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom des ultras'), 'Ultras Akbou');
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    expect(await screen.findByText('Béjaïa')).toBeTruthy();
    expect(screen.getByText('Tamanrasset')).toBeTruthy();
    expect(screen.getByText('Ligue Wilaya Béjaïa — Groupe 1')).toBeTruthy();
    expect(screen.getByTestId('club-create-wilaya-scroller').props.horizontal).toBe(true);

    fireEvent.press(screen.getByRole('button', { name: 'Béjaïa' }));

    expect(screen.getByTestId('club-create-city-scroller').props.horizontal).toBe(true);
    expect(screen.getByText('Sidi Aïch')).toBeTruthy();
  });

  it('submits the exact backend wilaya and city values', async () => {
    render(<ClubCreationScreen />, { wrapper: TestProviders });

    fireEvent.changeText(screen.getByLabelText('Nom du club'), 'JS Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom du stade'), 'Stade Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom des ultras'), 'Ultras Akbou');
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    fireEvent.press(await screen.findByRole('button', { name: 'Béjaïa' }));
    fireEvent.press(screen.getByRole('button', { name: 'Akbou' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    fireEvent.press(screen.getByRole('button', { name: 'Logo 01' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    fireEvent.press(screen.getByRole('button', { name: 'Maillot 01' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.press(screen.getByRole('button', { name: 'Maillot 11' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    fireEvent.press(screen.getByRole('button', { name: 'Valider le club' }));

    await waitFor(() => {
      expect(createClub).toHaveBeenCalledWith({
        awayKitId: 'away-01',
        city: 'Akbou',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        name: 'JS Akbou',
        stadiumName: 'Stade Akbou',
        ultrasName: 'Ultras Akbou',
        wilaya: 'Béjaïa',
      });
      expect(router.replace).toHaveBeenCalledWith('/club/interview');
    });
  });

  it('keeps crest and kit choices horizontal so the action button stays visible', async () => {
    render(<ClubCreationScreen />, { wrapper: TestProviders });

    fireEvent.changeText(screen.getByLabelText('Nom du club'), 'JS Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom du stade'), 'Stade Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom des ultras'), 'Ultras Akbou');
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Béjaïa' }));
    fireEvent.press(screen.getByRole('button', { name: 'Akbou' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    expect(screen.getByTestId('club-create-crest-scroller').props.horizontal).toBe(true);
    expect(screen.getByTestId('club-create-actions')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Logo 01' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    expect(screen.getByTestId('club-create-home-kit-scroller').props.horizontal).toBe(true);
    expect(screen.queryByTestId('club-create-away-kit-scroller')).toBeNull();
    expect(screen.getByTestId('club-create-actions')).toBeTruthy();
  });

  it('advances from home kit choice to away kit choice after selecting only the home kit', async () => {
    render(<ClubCreationScreen />, { wrapper: TestProviders });

    fireEvent.changeText(screen.getByLabelText('Nom du club'), 'JS Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom du stade'), 'Stade Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom des ultras'), 'Ultras Akbou');
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Béjaïa' }));
    fireEvent.press(screen.getByRole('button', { name: 'Akbou' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.press(screen.getByRole('button', { name: 'Logo 01' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    expect(screen.getByText('Maillot domicile')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Maillot 01' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    expect(await screen.findByText('Maillot extérieur')).toBeTruthy();
    expect(screen.getByTestId('club-create-away-kit-scroller').props.horizontal).toBe(true);
    expect(screen.queryByText('Choisis un maillot domicile et un maillot extérieur.')).toBeNull();
  });

  it('renders logo and kit image assets instead of drawn placeholders', async () => {
    render(<ClubCreationScreen />, { wrapper: TestProviders });

    fireEvent.changeText(screen.getByLabelText('Nom du club'), 'JS Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom du stade'), 'Stade Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom des ultras'), 'Ultras Akbou');
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Béjaïa' }));
    fireEvent.press(screen.getByRole('button', { name: 'Akbou' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    expect(screen.getByTestId('club-choice-image-crest-01')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Logo 01' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    expect(screen.getByTestId('club-choice-image-home-01')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Maillot 01' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));
    expect(screen.getByTestId('club-choice-image-away-01')).toBeTruthy();
  });

  it('uses lightweight thumbnails when rendering crest and kit choices', async () => {
    render(<ClubCreationScreen />, { wrapper: TestProviders });

    fireEvent.changeText(screen.getByLabelText('Nom du club'), 'JS Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom du stade'), 'Stade Akbou');
    fireEvent.changeText(screen.getByLabelText('Nom des ultras'), 'Ultras Akbou');
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Béjaïa' }));
    fireEvent.press(screen.getByRole('button', { name: 'Akbou' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    expect(screen.getByTestId('club-choice-image-crest-01').props.source).toEqual({
      uri: 'https://cdn.test/thumbs/logo1.png',
    });

    fireEvent.press(screen.getByRole('button', { name: 'Logo 01' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));

    expect(screen.getByTestId('club-choice-image-home-01').props.source).toEqual({
      uri: 'https://cdn.test/thumbs/maillot1.png',
    });
    fireEvent.press(screen.getByRole('button', { name: 'Maillot 01' }));
    fireEvent.press(screen.getByRole('button', { name: 'Étape suivante' }));
    expect(screen.getByTestId('club-choice-image-away-01').props.source).toEqual({
      uri: 'https://cdn.test/thumbs/maillot11.png',
    });
  });
});
