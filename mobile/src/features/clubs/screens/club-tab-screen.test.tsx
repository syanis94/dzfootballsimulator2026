import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Children, type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';

import { getMyClub } from '@/features/clubs/api/clubs-api';
import { claimGeneratedBoost, getMyClubFacilities } from '@/features/facilities/api/facilities-api';
import { getMyClubFinance } from '@/features/finances/api/finances-api';

import ClubTabScreen from '../../../app/(tabs)/club';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
  },
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
}));

jest.mock('@/features/facilities/api/facilities-api', () => ({
  claimGeneratedBoost: jest.fn(),
  getMyClubFacilities: jest.fn(),
}));

jest.mock('@/features/finances/api/finances-api', () => ({
  getMyClubFinance: jest.fn(),
}));

function TestProviders({ children }: PropsWithChildren) {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: {
        gcTime: 0,
      },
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
    jest.spyOn(Date, 'now').mockReturnValue(new Date('2026-05-03T10:00:00.000Z').getTime());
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
        homeKitId: 'home-01',
        id: 'club-1',
        foundedAt: '2026-04-28T20:00:00.000Z',
        name: 'Bejaia FC',
        needsInterview: false,
        squadAverageOverall: 61,
        stadiumName: 'Stade de Bejaia',
        teamOverall: 63,
        ultrasName: 'Ultras Bejaia',
        wilaya: 'Bejaia',
      },
    });
    jest.mocked(getMyClubFacilities).mockResolvedValue({
      facilities: {
        boostBalances: [
          {
            balance: 4,
            dailyAmount: 9,
            label: 'Boost attribut',
            maxPending: 10,
            pending: 5,
            type: 'ATTRIBUTE',
          },
          {
            balance: 2,
            dailyAmount: 8,
            label: 'Boost soins',
            maxPending: 10,
            pending: 3,
            type: 'CARE',
          },
          {
            balance: 1,
            dailyAmount: 7,
            label: 'Boost fatigue',
            maxPending: 10,
            pending: 3,
            type: 'FATIGUE',
          },
          {
            balance: 6,
            dailyAmount: 6,
            label: 'Boost moral',
            maxPending: 10,
            pending: 6,
            type: 'MORALE',
          },
        ],
        budgetMinor: 42_500_000,
        club: {
          id: 'club-1',
          name: 'Bejaia FC',
        },
        facilities: [
          {
            canUpgrade: true,
            category: 'STADIUM',
            description: 'Capacité, billetterie et coût d’entretien du stade.',
            effectLabel: '21 500 places · entretien 1 250 000 DZD',
            label: 'Stade',
            level: 6,
            maxLevel: 20,
            nextEffectLabel: '23 000 places · entretien 1 350 000 DZD',
            sortOrder: 1,
            type: 'STADIUM',
            upgradeCostMinor: 1_200_000,
          },
          {
            canUpgrade: true,
            category: 'MEDICAL',
            description: 'Récupération, fatigue et gestion des blessures.',
            effectLabel: 'Récupération 30% / 4,37h · risque blessure -10%',
            label: 'Infirmerie',
            level: 5,
            maxLevel: 20,
            nextEffectLabel: 'Récupération +18% · risque blessure -12%',
            sortOrder: 2,
            type: 'INFIRMARY',
            upgradeCostMinor: 520_000,
          },
          {
            canUpgrade: true,
            category: 'YOUTH',
            description: 'Développement des jeunes et potentiel futur.',
            effectLabel: 'Jeunes +12% · potentiel +2',
            label: 'Centre de formation',
            level: 6,
            maxLevel: 20,
            nextEffectLabel: 'Jeunes +14% · potentiel +3',
            sortOrder: 3,
            type: 'ACADEMY',
            upgradeCostMinor: 650_000,
          },
          {
            canUpgrade: true,
            category: 'SPORTING',
            description: 'Progression quotidienne, forme et travail tactique.',
            effectLabel: 'Progression +14% · forme +4',
            label: "Centre d'entraînement",
            level: 7,
            maxLevel: 20,
            nextEffectLabel: 'Progression +16% · forme +4',
            sortOrder: 4,
            type: 'TRAINING_CENTER',
            upgradeCostMinor: 900_000,
          },
        ],
        maintenanceMinor: 1_250_000,
      },
    });
    jest.mocked(claimGeneratedBoost).mockResolvedValue({
      facilities: {
        boostBalances: [
          {
            balance: 7,
            dailyAmount: 3,
            label: 'Boost soins',
            maxPending: 10,
            pending: 0,
            type: 'CARE',
          },
        ],
        budgetMinor: 42_500_000,
        club: {
          id: 'club-1',
          name: 'Bejaia FC',
        },
        facilities: [],
        maintenanceMinor: 1_250_000,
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
          projectedNetBeforeSalaryMinor: 0,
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

  it('renders a readable installation button grid without facility photos', async () => {
    render(<ClubTabScreen />, { wrapper: TestProviders });

    expect(await screen.findByTestId('club-installations-title')).toBeTruthy();
    expect(await screen.findByText('Bejaia FC')).toBeTruthy();
    expect(screen.getByText('Fondé le 28/04/2026 • Ligue Wilaya Béjaïa - Groupe 1')).toBeTruthy();
    expect(screen.queryByText(/Objectif/)).toBeNull();
    expect(screen.getByText('Budget club')).toBeTruthy();
    expect(screen.getByText('42,5 M DZD')).toBeTruthy();
    expect(screen.getByText('1,25 M DZD')).toBeTruthy();
    expect(screen.getByText('Prochaine : 15/05/2026')).toBeTruthy();
    expect(getMyClubFacilities).toHaveBeenCalledTimes(1);
    expect(getMyClubFinance).toHaveBeenCalledTimes(1);
    const grid = screen.getByTestId('club-installation-buttons');
    expect(grid).toBeTruthy();
    expect(ReactNative.StyleSheet.flatten(grid.props.style)).toMatchObject({
      alignSelf: 'stretch',
      flexWrap: 'nowrap',
      width: '100%',
    });
    expect(screen.getByText('Bureau de manager')).toBeTruthy();
    expect(screen.getByText('Stade')).toBeTruthy();
    expect(screen.getByText('Infirmerie')).toBeTruthy();
    expect(screen.getByText('Centre de formation')).toBeTruthy();
    expect(screen.getByText("Centre d'entraînement")).toBeTruthy();
    expect(screen.queryByText('Transfert et recrutement')).toBeNull();
    expect(screen.getAllByText('Améliorer')).toHaveLength(4);
    expect(screen.queryByTestId('club-stadium-photo')).toBeNull();
    expect(screen.queryByTestId('club-facility-photo')).toBeNull();
  });

  it('keeps installation cards visible when facilities data cannot load yet', async () => {
    jest.mocked(getMyClubFacilities).mockRejectedValueOnce(new Error('Facilities unavailable'));

    render(<ClubTabScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Bureau de manager')).toBeTruthy();
    expect(await screen.findByText('Stade')).toBeTruthy();
    expect(screen.getByText('Infirmerie')).toBeTruthy();
    expect(screen.getByText('Centre de formation')).toBeTruthy();
    expect(screen.getByText("Centre d'entraînement")).toBeTruthy();
    expect(screen.getAllByText('Améliorer')).toHaveLength(4);
  });

  it('shows facility stat graphs inside each installation card', async () => {
    render(<ClubTabScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Capacité')).toBeTruthy();
    expect(screen.getByText('25% global')).toBeTruthy();
    expect(screen.getByText('30% global')).toBeTruthy();
    expect(screen.getByText('35% global')).toBeTruthy();
    expect(screen.queryByText('80% global')).toBeNull();
    expect(screen.queryByText('90% global')).toBeNull();
    expect(screen.queryByText('94% global')).toBeNull();
    expect(screen.getAllByText('Amélioration')).toHaveLength(4);
    expect(screen.getAllByText('Niv. 6')).toHaveLength(4);
    expect(screen.getByText('21 500 places')).toBeTruthy();
    expect(screen.getByText('410 DZD')).toBeTruthy();
    expect(screen.getByText('520 DZD')).toBeTruthy();
    expect(screen.getByText('Tarif billet championnat')).toBeTruthy();
    expect(screen.getByText('Tarif billet coupe')).toBeTruthy();
    expect(screen.getByText('Récupération fatigue')).toBeTruthy();
    expect(screen.getByText('30% / 4,37h')).toBeTruthy();
    expect(screen.getByText('Boost soins/jour')).toBeTruthy();
    expect(screen.getByText('Boost fatigue/jour')).toBeTruthy();
    expect(screen.getByText('+8')).toBeTruthy();
    expect(screen.getByText('+7')).toBeTruthy();
    expect(screen.queryByText('Joueurs créés/saison')).toBeNull();
    expect(screen.getByText('Qualité joueurs')).toBeTruthy();
    expect(screen.getByText('Potentiel joueurs')).toBeTruthy();
    expect(screen.getByText('Boost moral/jour')).toBeTruthy();
    expect(screen.queryByText('Jetons recrutement/jour')).toBeNull();
    expect(screen.getAllByText('+6').length).toBeGreaterThan(0);
    expect(screen.getByText("Qualité d'entraînement")).toBeTruthy();
    expect(screen.getByText('Boost attribut/jour')).toBeTruthy();
    expect(screen.getByText('Récupération physique')).toBeTruthy();
    expect(screen.getByText('+9')).toBeTruthy();
    expect(screen.queryByText('Joueurs max/session')).toBeNull();
    expect(screen.getByTestId('club-installation-stat-bar-stadium-capacity')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stat-bar-infirmary-care-boosts')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stat-bar-infirmary-fatigue-boosts')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stat-bar-infirmary-upgrade')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stat-bar-academy-upgrade')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stat-bar-academy-morale-boosts')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stat-bar-training-upgrade')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stat-bar-training-attribute-boosts')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stats-stadium-first-upgrade')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stats-infirmary-first-upgrade')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stats-academy-first-upgrade')).toBeTruthy();
    expect(screen.getByTestId('club-installation-stats-training-first-upgrade')).toBeTruthy();
  });

  it('shows generated boosts at the top and claims them into the home balance', async () => {
    render(<ClubTabScreen />, { wrapper: TestProviders });

    expect(await screen.findByTestId('club-generated-boosts')).toBeTruthy();
    expect(screen.getByText('Boost attribut')).toBeTruthy();
    expect(screen.getByText('+5')).toBeTruthy();
    expect(screen.getByText('Boost soins')).toBeTruthy();
    expect(screen.getAllByText('+3').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Boost fatigue')).toBeTruthy();
    expect(screen.getByText('Boost moral')).toBeTruthy();
    expect(screen.getByTestId('club-generated-boost-icon-ATTRIBUTE').props.source).toBeTruthy();
    expect(screen.getByTestId('club-generated-boost-icon-CARE').props.source).toBeTruthy();
    expect(screen.getByTestId('club-generated-boost-icon-FATIGUE').props.source).toBeTruthy();
    expect(screen.getByTestId('club-generated-boost-icon-MORALE').props.source).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Récupérer Boost soins +3' }));

    await waitFor(() => {
      expect(claimGeneratedBoost).toHaveBeenCalled();
    });
    expect(jest.mocked(claimGeneratedBoost).mock.calls[0][0]).toBe('CARE');
  });

  it('places the manager office first in the grid with a professional image', async () => {
    render(<ClubTabScreen />, { wrapper: TestProviders });

    const grid = await screen.findByTestId('club-installation-buttons');
    const firstGridChild = Children.toArray(grid.props.children)[0] as { props: { testID?: string } };
    expect(firstGridChild.props.testID).toBe('club-manager-office-grid-card');

    const stadiumCard = await screen.findByTestId('club-installation-card-stadium');
    expect(ReactNative.StyleSheet.flatten(stadiumCard.props.style).minHeight).toBeGreaterThanOrEqual(150);

    const managerOfficeCard = screen.getByTestId('club-manager-office-grid-card');
    expect(ReactNative.StyleSheet.flatten(managerOfficeCard.props.style)).toMatchObject({
      flex: 1,
      minWidth: 0,
    });
    expect(ReactNative.StyleSheet.flatten(managerOfficeCard.props.style).width).toBeUndefined();
    const managerOfficeImage = screen.getByTestId('club-manager-office-image');
    expect(managerOfficeImage.props.source).toBeTruthy();
    const managerOfficeImageStyle = ReactNative.StyleSheet.flatten(managerOfficeImage.props.style);
    expect(managerOfficeImageStyle).toMatchObject({
      width: '100%',
    });
    expect(managerOfficeImageStyle.height).toBeLessThanOrEqual(52);
    expect(screen.queryByTestId('club-manager-office-drawn-image')).toBeNull();
  });

  it('opens the active installation screen from each improve button', async () => {
    render(<ClubTabScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByLabelText('Améliorer Stade'));

    expect(router.push).toHaveBeenCalledWith('/club/installations/stadium');
  });

  it('opens the manager office from the grid card', async () => {
    render(<ClubTabScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByLabelText('Bureau de manager'));

    expect(router.push).toHaveBeenCalledWith('/club/manager-office');
  });

  it('opens customization when the manager presses the club header', async () => {
    render(<ClubTabScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByLabelText('Personnaliser mon club'));

    expect(router.push).toHaveBeenCalledWith('/club/customize');
  });
});
