import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { getMyClub, updateMyClub } from '@/features/clubs/api/clubs-api';
import { ClubCustomizationScreen } from './club-customization-screen';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
  },
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
  updateMyClub: jest.fn(),
}));

function TestProviders({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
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

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('ClubCustomizationScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Akbou',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'JS Akbou',
        needsInterview: false,
        stadiumName: 'Stade Akbou',
        teamOverall: 63,
        ultrasName: 'Ultras Akbou',
        wilaya: 'Béjaïa',
      },
    });
    jest.mocked(updateMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-07',
        city: 'Akbou',
        crestId: 'crest-09',
        homeKitId: 'home-04',
        id: 'club-1',
        name: 'US Soummam',
        needsInterview: false,
        stadiumName: 'Stade Soummam',
        teamOverall: 63,
        ultrasName: 'Ultras Soummam',
        wilaya: 'Béjaïa',
      },
    });
  });

  it('prefills the current club and saves edited identity, crest and kits', async () => {
    render(<ClubCustomizationScreen />, { wrapper: TestProviders });

    expect(await screen.findByDisplayValue('JS Akbou')).toBeTruthy();
    expect(screen.getByDisplayValue('Stade Akbou')).toBeTruthy();
    expect(screen.getByDisplayValue('Ultras Akbou')).toBeTruthy();

    fireEvent.changeText(screen.getByLabelText('Nom du club'), 'US Soummam');
    fireEvent.changeText(screen.getByLabelText('Nom du stade'), 'Stade Soummam');
    fireEvent.changeText(screen.getByLabelText('Nom des ultras'), 'Ultras Soummam');
    fireEvent.press(screen.getByRole('button', { name: 'Numidia' }));
    fireEvent.press(screen.getByRole('button', { name: 'Noir Or' }));
    fireEvent.press(screen.getByRole('button', { name: 'Indigo' }));
    fireEvent.press(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() => {
      expect(updateMyClub).toHaveBeenCalledWith({
        awayKitId: 'away-07',
        crestId: 'crest-09',
        homeKitId: 'home-04',
        name: 'US Soummam',
        stadiumName: 'Stade Soummam',
        ultrasName: 'Ultras Soummam',
      });
      expect(router.back).toHaveBeenCalled();
    });
  });

  it('shows a validation message before saving incomplete identity fields', async () => {
    render(<ClubCustomizationScreen />, { wrapper: TestProviders });

    await screen.findByDisplayValue('JS Akbou');

    fireEvent.changeText(screen.getByLabelText('Nom du club'), 'A');
    fireEvent.press(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    expect(screen.getByText('Entre un nom de club valide.')).toBeTruthy();
    expect(updateMyClub).not.toHaveBeenCalled();
  });
});
