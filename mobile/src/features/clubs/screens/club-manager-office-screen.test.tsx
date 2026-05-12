import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Children, type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';

import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMyClubFinance } from '@/features/finances/api/finances-api';

import { ClubManagerOfficeScreen } from './club-manager-office-screen';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    push: jest.fn(),
  },
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
}));

jest.mock('@/features/finances/api/finances-api', () => ({
  getMyClubFinance: jest.fn(),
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

describe('ClubManagerOfficeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        budgetMinor: 42_500_000,
        city: 'Bejaia',
        crestId: 'crest-01',
        divisionName: 'Ligue Wilaya Béjaïa - Groupe 1',
        economySummary: {
          budgetMinor: 42_500_000,
          maintenanceMinor: 1_250_000,
          monthlyIncomeMinor: 0,
          monthlyRevenueBase: 0,
          monthlySalaryBill: 0,
          netBalanceMinor: 8_400_000,
          payrollPressureCycles: 0,
          sponsorIncomeMinor: 0,
          sponsorTier: 'LOCAL',
          stadiumCapacity: 21_500,
          stadiumIncomeMinor: 1_800_000,
          stadiumTicketPriceMinor: 320,
          transferPressure: 0,
        },
        foundedAt: '2026-04-28T20:00:00.000Z',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'Bejaia FC',
        needsInterview: false,
        squadAverageOverall: 61,
        stadiumName: 'Stade de Bejaia',
        teamOverall: 63,
        ultrasName: 'Ultras Bejaia',
        wilaya: 'Bejaia',
      },
    });
    jest.mocked(getMyClubFinance).mockResolvedValue({
      finance: {
        activeCupTicket: {
          key: 'wilayaCupTicketPriceMinor',
          label: 'Coupe Wilaya',
          priceMinor: 520,
        },
        accounting: {
          budgetMinor: 42_500_000,
          ledgerExpenseMinor: 0,
          ledgerNetMinor: 0,
          ledgerRevenueMinor: 0,
          maintenanceMinor: 1_250_000,
          projectedBaseRevenueMinor: 0,
          projectedExpenseBeforeSalaryMinor: 1_250_000,
          projectedNetAfterSeasonSalaryMinor: 0,
          projectedNetBeforeSalaryMinor: 8_400_000,
          projectedRevenueMinor: 0,
          projectedSponsorIncomeMinor: 0,
          projectedStadiumIncomeMinor: 0,
          seasonSalaryDueMinor: 0,
        },
        club: {
          id: 'club-1',
          name: 'Bejaia FC',
        },
        matchBonuses: {
          drawBonusMinor: 0,
          winBonusMinor: 0,
        },
        recentTransactions: [],
        sponsors: {
          availableOffers: [],
          current: null,
        },
        ticketSettings: {
          algeriaCupTicketPriceMinor: 700,
          championshipTicketPriceMinor: 410,
          wilayaCupTicketPriceMinor: 520,
        },
      },
    });
  });

  it('organizes every manager office section in a readable command grid', async () => {
    render(<ClubManagerOfficeScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Bureau de manager')).toBeTruthy();
    expect((await screen.findAllByText('Bejaia FC')).length).toBeGreaterThan(0);
    expect((await screen.findAllByText('42,5 M DZD')).length).toBeGreaterThan(0);
    expect((await screen.findAllByText('+8,4 M DZD')).length).toBeGreaterThan(0);
    expect(screen.getByTestId('manager-office-command-grid')).toBeTruthy();
    expect(screen.getAllByText('Boîte mail').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Finance').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Transfert et recrutement').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Négociation contrat').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Personnaliser club').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Trophées').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Réalisations').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Statistiques').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('manager-office-focus-panel')).toBeNull();
  });

  it('keeps the manager office command grid fully visible without scrolling on compact Android layouts', async () => {
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 360,
      scale: 1,
      width: 760,
    });

    render(<ClubManagerOfficeScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Bureau de manager')).toBeTruthy();
    expect(screen.queryByTestId('manager-office-command-scroll')).toBeNull();
    expect(screen.getByTestId('manager-office-command-grid')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Statistiques' })).toBeTruthy();
  });

  it('forces four manager office cards per row on compact Android layouts', async () => {
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 360,
      scale: 1,
      width: 760,
    });

    render(<ClubManagerOfficeScreen />, { wrapper: TestProviders });

    const financeCard = await screen.findByRole('button', { name: 'Finance' });
    const rowStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('manager-office-command-row-0').props.style);
    const cardStyle = ReactNative.StyleSheet.flatten(financeCard.props.style);

    expect(rowStyle.flexDirection).toBe('row');
    expect(cardStyle.flex).toBe(1);
    expect(cardStyle.height).toBeGreaterThanOrEqual(82);
    expect(cardStyle.height).toBeLessThanOrEqual(92);
    expect(cardStyle.width).toBeUndefined();
    expect(cardStyle.flexBasis).toBeUndefined();
  });

  it('does not reserve tab-bar padding below the manager office grid', async () => {
    render(<ClubManagerOfficeScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Bureau de manager')).toBeTruthy();
    const screenStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('manager-office-safe-area').props.style);

    expect(screenStyle.paddingBottom).toBeLessThanOrEqual(2);
  });

  it('renders manager office modules as exactly two rows of four cards', async () => {
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 360,
      scale: 1,
      width: 760,
    });

    render(<ClubManagerOfficeScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Bureau de manager')).toBeTruthy();
    expect(Children.count(screen.getByTestId('manager-office-command-row-0').props.children)).toBe(4);
    expect(Children.count(screen.getByTestId('manager-office-command-row-1').props.children)).toBe(4);
    expect(screen.queryByTestId('manager-office-command-row-2')).toBeNull();
  });

  it.each([
    ['Boîte mail', '/club/manager-office/mail'],
    ['Finance', '/club/manager-office/finance'],
    ['Transfert et recrutement', '/club/manager-office/transfers'],
    ['Négociation contrat', '/club/manager-office/contracts'],
    ['Personnaliser club', '/club/customize'],
    ['Trophées', '/club/manager-office/trophies'],
    ['Réalisations', '/club/manager-office/achievements'],
    ['Statistiques', '/club/manager-office/statistics'],
  ])('opens the %s screen directly', async (label, route) => {
    render(<ClubManagerOfficeScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: label }));

    expect(router.push).toHaveBeenCalledWith(route);
  });
});
