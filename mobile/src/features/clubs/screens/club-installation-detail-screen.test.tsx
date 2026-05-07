import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';

import { getMyClub } from '@/features/clubs/api/clubs-api';
import {
  claimGeneratedBoost,
  getMyClubFacilities,
  upgradeClubFacility,
} from '@/features/facilities/api/facilities-api';
import {
  getMyClubFinance,
  updateFinanceTicketSettings,
} from '@/features/finances/api/finances-api';

import { ClubInstallationDetailScreen } from './club-installation-detail-screen';

let mockInstallationId = 'stadium';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
  },
  useLocalSearchParams: jest.fn(() => ({ installationId: mockInstallationId })),
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
}));

jest.mock('@/features/facilities/api/facilities-api', () => ({
  claimGeneratedBoost: jest.fn(),
  getMyClubFacilities: jest.fn(),
  upgradeClubFacility: jest.fn(),
}));

jest.mock('@/features/finances/api/finances-api', () => ({
  getMyClubFinance: jest.fn(),
  updateFinanceTicketSettings: jest.fn(),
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

async function flushQueryUpdates() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

const facilitiesResponse = {
  facilities: {
    boostBalances: [
      {
        balance: 4,
        dailyAmount: 4,
        label: 'Boost attribut',
        pending: 5,
        type: 'ATTRIBUTE' as const,
      },
      {
        balance: 2,
        dailyAmount: 3,
        label: 'Boost soins',
        pending: 3,
        type: 'CARE' as const,
      },
      {
        balance: 1,
        dailyAmount: 3,
        label: 'Boost fatigue',
        pending: 3,
        type: 'FATIGUE' as const,
      },
      {
        balance: 6,
        dailyAmount: 3,
        label: 'Boost moral',
        pending: 6,
        type: 'MORALE' as const,
      },
    ],
    budgetMinor: 2_000_000,
    club: {
      id: 'club-1',
      name: 'Bejaia FC',
    },
    facilities: [
      {
        canUpgrade: true,
        category: 'STADIUM' as const,
        description: 'Capacité, billetterie et coût d’entretien du stade.',
        effectLabel: '21 500 places · entretien 1 250 000 DZD',
        label: 'Stade',
        level: 6,
        maxLevel: 20,
        nextEffectLabel: '23 000 places · entretien 1 350 000 DZD',
        sortOrder: 1,
        type: 'STADIUM' as const,
        upgradeCostMinor: 1_200_000,
      },
      {
        canUpgrade: true,
        category: 'MEDICAL' as const,
        description: 'Récupération, fatigue et gestion des blessures.',
        effectLabel: 'Récupération 30% / 4,37h · risque blessure -10%',
        label: 'Infirmerie',
        level: 5,
        maxLevel: 20,
        nextEffectLabel: 'Récupération 30% / 4,21h · risque blessure -12%',
        sortOrder: 2,
        type: 'INFIRMARY' as const,
        upgradeCostMinor: 520_000,
      },
      {
        canUpgrade: true,
        category: 'YOUTH' as const,
        description: 'Développement des jeunes et potentiel futur.',
        effectLabel: 'Jeunes +12% · potentiel +2',
        label: 'Centre de formation',
        level: 6,
        maxLevel: 20,
        nextEffectLabel: 'Jeunes +14% · potentiel +3',
        sortOrder: 3,
        type: 'ACADEMY' as const,
        upgradeCostMinor: 650_000,
      },
      {
        canUpgrade: true,
        category: 'SPORTING' as const,
        description: 'Progression quotidienne, forme et travail tactique.',
        effectLabel: 'Progression +14% · forme +4',
        label: "Centre d'entraînement",
        level: 7,
        maxLevel: 20,
        nextEffectLabel: 'Progression +16% · forme +4',
        sortOrder: 4,
        type: 'TRAINING_CENTER' as const,
        upgradeCostMinor: 900_000,
      },
    ],
    maintenanceMinor: 1_250_000,
  },
};

describe('ClubInstallationDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockInstallationId = 'stadium';
    jest.mocked(useLocalSearchParams).mockImplementation(() => ({ installationId: mockInstallationId }));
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
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        budgetMinor: 42_500_000,
        city: 'Bejaia',
        crestId: 'crest-01',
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
        name: 'Bejaia FC',
        needsInterview: false,
        squadAverageOverall: 61,
        stadiumName: 'Stade de Bejaia',
        teamOverall: 63,
        ultrasName: 'Ultras Bejaia',
        wilaya: 'Bejaia',
      },
    });
    jest.mocked(getMyClubFacilities).mockResolvedValue(facilitiesResponse);
    jest.mocked(upgradeClubFacility).mockResolvedValue(facilitiesResponse);
    jest.mocked(claimGeneratedBoost).mockResolvedValue(facilitiesResponse);
    jest.mocked(getMyClubFinance).mockResolvedValue({
      finance: {
        accounting: {
          budgetMinor: 42_500_000,
          ledgerExpenseMinor: 0,
          ledgerNetMinor: 0,
          ledgerRevenueMinor: 0,
          maintenanceMinor: 1_250_000,
          projectedBaseRevenueMinor: 0,
          projectedExpenseBeforeSalaryMinor: 0,
          projectedNetAfterSeasonSalaryMinor: 0,
          projectedNetBeforeSalaryMinor: 0,
          projectedRevenueMinor: 2_400_000,
          projectedSponsorIncomeMinor: 0,
          projectedStadiumIncomeMinor: 2_400_000,
          seasonSalaryDueMinor: 0,
        },
        activeCupTicket: {
          key: 'wilayaCupTicketPriceMinor',
          label: 'Coupe Wilaya',
          priceMinor: 180,
        },
        club: {
          id: 'club-1',
          name: 'Bejaia FC',
        },
        matchBonuses: {
          drawBonusMinor: 4_000,
          winBonusMinor: 12_000,
        },
        recentTransactions: [],
        sponsors: {
          availableOffers: [],
          current: null,
        },
        ticketSettings: {
          algeriaCupTicketPriceMinor: 210,
          championshipTicketPriceMinor: 320,
          wilayaCupTicketPriceMinor: 180,
        },
      },
    });
    jest.mocked(updateFinanceTicketSettings).mockResolvedValue({
      finance: {
        accounting: {
          budgetMinor: 42_500_000,
          ledgerExpenseMinor: 0,
          ledgerNetMinor: 0,
          ledgerRevenueMinor: 0,
          maintenanceMinor: 1_250_000,
          projectedBaseRevenueMinor: 0,
          projectedExpenseBeforeSalaryMinor: 0,
          projectedNetAfterSeasonSalaryMinor: 0,
          projectedNetBeforeSalaryMinor: 0,
          projectedRevenueMinor: 2_700_000,
          projectedSponsorIncomeMinor: 0,
          projectedStadiumIncomeMinor: 2_700_000,
          seasonSalaryDueMinor: 0,
        },
        activeCupTicket: {
          key: 'wilayaCupTicketPriceMinor',
          label: 'Coupe Wilaya',
          priceMinor: 190,
        },
        club: {
          id: 'club-1',
          name: 'Bejaia FC',
        },
        matchBonuses: {
          drawBonusMinor: 4_000,
          winBonusMinor: 12_000,
        },
        recentTransactions: [],
        sponsors: {
          availableOffers: [],
          current: null,
        },
        ticketSettings: {
          algeriaCupTicketPriceMinor: 210,
          championshipTicketPriceMinor: 330,
          wilayaCupTicketPriceMinor: 190,
        },
      },
    });
  });

  it('renders the stadium screen with capacity, tickets and upgrade action', async () => {
    mockInstallationId = 'stadium';

    render(<ClubInstallationDetailScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Stade')).toBeTruthy();
    expect(await screen.findByText('Capacité du stade')).toBeTruthy();
    expect(screen.getByText('21 500 places')).toBeTruthy();
    expect(screen.getByText('Tarif billet championnat')).toBeTruthy();
    expect(screen.getAllByText('320 DZD').length).toBeGreaterThan(0);
    expect(screen.getByText('Tarif billet Coupe Wilaya')).toBeTruthy();
    expect(screen.getAllByText('180 DZD').length).toBeGreaterThan(0);
    expect(screen.getByText('Coût amélioration')).toBeTruthy();
    expect(screen.getByText('1,2 M DZD')).toBeTruthy();
    expect(screen.getByText('Durée travaux')).toBeTruthy();
    expect(screen.getByText('8 jours')).toBeTruthy();
    expect(screen.getByText('Budget travaux')).toBeTruthy();
    expect(screen.getAllByText('Budget prêt').length).toBeGreaterThan(0);
    expect(screen.getByText('Tarifs billetterie')).toBeTruthy();
    expect(screen.getByText('Championnat')).toBeTruthy();
    expect(screen.getByText('Coupe Wilaya')).toBeTruthy();
    expect(screen.queryByText('Développement')).toBeNull();
    expect(screen.getByText('Investissement stade')).toBeTruthy();
    expect(screen.getByText('Niv. 6 vers 7')).toBeTruthy();
    expect(screen.getByText('Progression vers niveau 7')).toBeTruthy();
    expect(screen.getByText('30% atteint')).toBeTruthy();
    expect(screen.getByText('Temps estimé')).toBeTruthy();
    expect(screen.getByText('8 jours de travaux')).toBeTruthy();
    expect(screen.getByText('Gains au prochain niveau')).toBeTruthy();
    expect(screen.getByText('+1 500 places')).toBeTruthy();
    expect(screen.getByText('Entretien +100 000 DZD')).toBeTruthy();
    expect(screen.getByTestId('installation-detail-right-scroll')).toBeTruthy();
    const metricsList = screen.getByTestId('installation-detail-metrics-list');
    expect(ReactNative.StyleSheet.flatten(metricsList.props.style)).toMatchObject({
      flexDirection: 'column',
    });
    const capacityRow = screen.getByTestId('installation-detail-metric-row-capacity');
    expect(ReactNative.StyleSheet.flatten(capacityRow.props.style).minHeight).toBeLessThanOrEqual(30);
    expect(ReactNative.StyleSheet.flatten(screen.getByTestId('installation-detail-metrics-panel').props.style).flex).toBeUndefined();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: "Lancer l'amélioration Stade" }));
    });
    await flushQueryUpdates();

    await waitFor(() => {
      expect(ReactNative.Alert.alert).toHaveBeenCalledWith(
        "Confirmer l'amélioration",
        expect.stringContaining('Nouveau budget'),
        expect.any(Array),
      );
      expect(jest.mocked(upgradeClubFacility).mock.calls[0][0]).toBe('STADIUM');
    });
  });

  it('keeps stadium upgrade details visible when the club budget is too low', async () => {
    mockInstallationId = 'stadium';
    jest.mocked(getMyClubFacilities).mockResolvedValue({
      facilities: {
        ...facilitiesResponse.facilities,
        budgetMinor: 1_000_000,
        facilities: facilitiesResponse.facilities.facilities.map((facility) =>
          facility.type === 'STADIUM'
            ? {
                ...facility,
                canUpgrade: false,
              }
            : facility,
        ),
      },
    });

    render(<ClubInstallationDetailScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Capacité du stade')).toBeTruthy();
    expect(screen.getByText('Coût amélioration')).toBeTruthy();
    expect(screen.getByText('1,2 M DZD')).toBeTruthy();
    expect(screen.getByText('Durée travaux')).toBeTruthy();
    expect(screen.getByText('8 jours')).toBeTruthy();
    expect(screen.getByText('Budget travaux')).toBeTruthy();
    expect(screen.getAllByText('Il manque 200 000 DZD').length).toBeGreaterThan(0);
    expect(screen.getByText('Budget insuffisant')).toBeTruthy();
    expect(screen.getByText('Niv. 6 vers 7')).toBeTruthy();
    expect(screen.getByText('8 jours de travaux')).toBeTruthy();
    expect(screen.queryByText('Max')).toBeNull();
    expect(screen.queryByText('Terminé')).toBeNull();
    expect(screen.queryByText('Niveau maximum')).toBeNull();
  });

  it('estimates upgrade details instead of showing max state when level 1 data has no cost yet', async () => {
    mockInstallationId = 'stadium';
    jest.mocked(getMyClubFacilities).mockResolvedValue({
      facilities: {
        ...facilitiesResponse.facilities,
        facilities: facilitiesResponse.facilities.facilities.map((facility) =>
          facility.type === 'STADIUM'
            ? {
                ...facility,
                canUpgrade: false,
                effectLabel: '1 500 places · entretien 15 000 DZD',
                level: 1,
                maxLevel: 20,
                nextEffectLabel: null,
                upgradeCostMinor: null,
              }
            : facility,
        ),
        maintenanceMinor: 15_000,
      },
    });
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        budgetMinor: 42_500_000,
        city: 'Bejaia',
        crestId: 'crest-01',
        economySummary: {
          budgetMinor: 42_500_000,
          maintenanceMinor: 15_000,
          monthlyIncomeMinor: 0,
          monthlyRevenueBase: 0,
          monthlySalaryBill: 0,
          netBalanceMinor: 8_400_000,
          payrollPressureCycles: 0,
          sponsorIncomeMinor: 0,
          sponsorTier: 'LOCAL',
          stadiumCapacity: 1_500,
          stadiumIncomeMinor: 0,
          stadiumTicketPriceMinor: 320,
          transferPressure: 0,
        },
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

    render(<ClubInstallationDetailScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Capacité du stade')).toBeTruthy();
    expect(screen.getByText('2 200 places · entretien 22 000 DZD')).toBeTruthy();
    expect(screen.getByText('180 000 DZD')).toBeTruthy();
    expect(screen.getByText('3 jours')).toBeTruthy();
    expect(screen.getByText('Niv. 1 vers 2')).toBeTruthy();
    expect(screen.getByText('5% atteint')).toBeTruthy();
    expect(screen.getByText('+700 places')).toBeTruthy();
    expect(screen.getByText('Entretien +7 000 DZD')).toBeTruthy();
    expect(screen.queryByText('Niveau max')).toBeNull();
    expect(screen.queryByText('Aucun chantier')).toBeNull();
    expect(screen.queryByText('Aucun coût')).toBeNull();
    expect(screen.queryByText('+0 places')).toBeNull();
  });

  it('updates championship and active cup ticket prices from the stadium screen', async () => {
    mockInstallationId = 'stadium';

    render(<ClubInstallationDetailScreen />, { wrapper: TestProviders });

    await screen.findByText('Tarifs billetterie');
    fireEvent.press(screen.getByRole('button', { name: 'Augmenter prix billet championnat' }));
    fireEvent.press(screen.getByRole('button', { name: 'Augmenter prix billet Coupe Wilaya' }));

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Enregistrer tarifs billetterie' }));
    });
    await flushQueryUpdates();

    await waitFor(() => {
      expect(updateFinanceTicketSettings).toHaveBeenCalled();
    });
    expect(jest.mocked(updateFinanceTicketSettings).mock.calls[0][0]).toEqual({
      algeriaCupTicketPriceMinor: 210,
      championshipTicketPriceMinor: 330,
      wilayaCupTicketPriceMinor: 190,
    });
  });

  it('renders the infirmary screen with care and fatigue generation capped at 10', async () => {
    mockInstallationId = 'infirmary';
    jest.mocked(getMyClubFacilities).mockResolvedValueOnce({
      facilities: {
        ...facilitiesResponse.facilities,
        boostBalances: facilitiesResponse.facilities.boostBalances.map((boost) =>
          boost.type === 'CARE'
            ? { ...boost, dailyAmount: 8 }
            : boost.type === 'FATIGUE'
              ? { ...boost, dailyAmount: 7 }
              : boost,
        ),
      },
    });

    render(<ClubInstallationDetailScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Infirmerie')).toBeTruthy();
    expect(await screen.findByText('Récupération fatigue')).toBeTruthy();
    expect(screen.getByText('30% / 4,37h')).toBeTruthy();
    expect(screen.getAllByText('Boost soins/jour').length).toBeGreaterThan(0);
    expect(within(screen.getByTestId('installation-detail-metric-row-care-boosts')).getByText('+8')).toBeTruthy();
    expect(screen.getByText('Stock soins')).toBeTruthy();
    expect(screen.getAllByText('3/10').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Boost fatigue/jour').length).toBeGreaterThan(0);
    expect(within(screen.getByTestId('installation-detail-metric-row-fatigue-boosts')).getByText('+7')).toBeTruthy();
    expect(screen.getByText('Stock fatigue')).toBeTruthy();
    expect(screen.getByText('Développement')).toBeTruthy();
    expect(screen.getByText('Soins + fatigue générés chaque jour selon le niveau')).toBeTruthy();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Récupérer Boost soins' }));
    });
    await flushQueryUpdates();

    await waitFor(() => {
      expect(jest.mocked(claimGeneratedBoost).mock.calls[0][0]).toBe('CARE');
    });
  });

  it('renders the academy screen with morale generation instead of recruitment tokens', async () => {
    mockInstallationId = 'academy';

    render(<ClubInstallationDetailScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Centre de formation')).toBeTruthy();
    expect(await screen.findByText('Qualité joueurs')).toBeTruthy();
    expect(screen.getByText('Potentiel joueurs')).toBeTruthy();
    expect(screen.getAllByText('Boost moral/jour').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+3').length).toBeGreaterThan(0);
    expect(screen.getByText('Stock moral')).toBeTruthy();
    expect(screen.getByText('6/10')).toBeTruthy();
    expect(screen.getByText('Développement')).toBeTruthy();
    expect(screen.getByText('Boost moral généré pour soutenir le groupe')).toBeTruthy();
    expect(screen.queryByText('Jetons recrutement/jour')).toBeNull();
  });

  it('goes back from the detail header', async () => {
    render(<ClubInstallationDetailScreen />, { wrapper: TestProviders });

    await screen.findByText('Capacité du stade');
    fireEvent.press(await screen.findByRole('button', { name: 'Retour installations' }));

    expect(router.back).toHaveBeenCalled();
  });
});
