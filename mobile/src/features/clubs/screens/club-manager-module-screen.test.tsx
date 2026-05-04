import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';

import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMySeason } from '@/features/competitions/api/competitions-api';
import { getMyClubFacilities } from '@/features/facilities/api/facilities-api';
import { getMyClubFinance } from '@/features/finances/api/finances-api';
import { getMyDivisionNews } from '@/features/news/api/news-api';
import { getManagerInbox, markManagerInboxRead, respondToManagerInboxMessage } from '@/features/notifications/manager-inbox-api';
import { getMySquad } from '@/features/squad/api/squad-api';

import {
  ClubManagerAchievementsScreen,
  ClubManagerContractsScreen,
  ClubManagerFinanceScreen,
  ClubManagerMailScreen,
  ClubManagerStatisticsScreen,
  ClubManagerTransfersScreen,
  ClubManagerTrophiesScreen,
} from './club-manager-module-screen';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    push: jest.fn(),
  },
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
}));

jest.mock('@/features/competitions/api/competitions-api', () => ({
  getMySeason: jest.fn(),
}));

jest.mock('@/features/facilities/api/facilities-api', () => ({
  getMyClubFacilities: jest.fn(),
}));

jest.mock('@/features/finances/api/finances-api', () => ({
  getMyClubFinance: jest.fn(),
}));

jest.mock('@/features/news/api/news-api', () => ({
  getMyDivisionNews: jest.fn(),
}));

jest.mock('@/features/notifications/manager-inbox-api', () => {
  const actual = jest.requireActual('@/features/notifications/manager-inbox-api');
  return {
    ...actual,
    getManagerInbox: jest.fn(),
    markManagerInboxRead: jest.fn(),
    respondToManagerInboxMessage: jest.fn(),
  };
});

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

describe('club manager module screens', () => {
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
          monthlyIncomeMinor: 2_100_000,
          monthlyRevenueBase: 2_300_000,
          monthlySalaryBill: 1_350_000,
          netBalanceMinor: 8_400_000,
          payrollPressureCycles: 0,
          sponsorIncomeMinor: 900_000,
          sponsorTier: 'LOCAL',
          stadiumCapacity: 21_500,
          stadiumIncomeMinor: 1_800_000,
          stadiumTicketPriceMinor: 410,
          transferPressure: 18,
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
          ledgerExpenseMinor: 420_000,
          ledgerNetMinor: 1_200_000,
          ledgerRevenueMinor: 1_620_000,
          maintenanceMinor: 1_250_000,
          projectedBaseRevenueMinor: 2_300_000,
          projectedExpenseBeforeSalaryMinor: 1_250_000,
          projectedNetAfterSeasonSalaryMinor: 7_050_000,
          projectedNetBeforeSalaryMinor: 8_400_000,
          projectedRevenueMinor: 9_650_000,
          projectedSponsorIncomeMinor: 900_000,
          projectedStadiumIncomeMinor: 1_800_000,
          seasonSalaryDueMinor: 1_350_000,
        },
        club: {
          id: 'club-1',
          name: 'Bejaia FC',
        },
        matchBonuses: {
          drawBonusMinor: 80_000,
          winBonusMinor: 180_000,
        },
        recentTransactions: [
          {
            amountMinor: 1_800_000,
            clubId: 'club-1',
            createdAt: '2026-05-01T10:00:00.000Z',
            id: 'txn-1',
            label: 'Recette billetterie',
            type: 'REVENUE',
          },
        ],
        sponsors: {
          availableOffers: [
            {
              id: 'sponsor-1',
              name: 'Djezzy Local',
              reputationRequired: 12,
              seasonIncomeMinor: 3_500_000,
              signingBonusMinor: 900_000,
              tier: 'LOCAL',
            },
          ],
          current: null,
        },
        ticketSettings: {
          algeriaCupTicketPriceMinor: 700,
          championshipTicketPriceMinor: 410,
          wilayaCupTicketPriceMinor: 520,
        },
      },
    });
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        playerFixture('p-1', 'Karim Bouali', 'ST', 67, 78, 21, 420_000, '2026-08-30T00:00:00.000Z', {
          morale: 28,
        }),
        playerFixture('p-2', 'Yanis Haddad', 'LW', 62, 82, 19, 320_000, '2027-06-30T00:00:00.000Z', {
          form: 9,
        }),
        playerFixture('p-3', 'Samir Amrane', 'CB', 59, 70, 29, 610_000, '2026-07-15T00:00:00.000Z', {
          matchesPlayedThisDivisionCycle: 0,
        }),
      ],
      teamOverall: 63,
    });
    jest.mocked(getMySeason).mockResolvedValue({
      currentMatchday: 4,
      division: {
        clubCount: 16,
        code: 'W-BEJ-1',
        id: 'division-1',
        level: 'WILAYA',
        name: 'Ligue Wilaya Béjaïa - Groupe 1',
        regionName: null,
        sector: null,
        wilayaName: 'Béjaïa',
      },
      nextMatch: {
        awayClubId: 'club-2',
        awayClubName: 'US Akbou',
        awayManagerName: null,
        awayScore: null,
        awayStarters: [],
        awayTeamOverall: 58,
        competitionType: 'CHAMPIONSHIP',
        cupRound: null,
        cupRoundName: null,
        homeClubId: 'club-1',
        homeClubName: 'Bejaia FC',
        homeManagerName: null,
        homeScore: null,
        homeStarters: [],
        homeTeamOverall: 63,
        id: 'match-1',
        isCurrentUserMatch: true,
        matchday: 4,
        playedAt: null,
        scheduledAt: '2026-05-06T20:00:00.000Z',
        stats: null,
        status: 'SCHEDULED',
        substitutions: [],
        summaryEvents: [],
      },
      recentForm: ['V', 'N', 'D'],
      scheduledMatches: [],
      season: {
        code: '2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings: [
        {
          clubId: 'club-9',
          clubName: 'Leader FC',
          drawn: 0,
          goalDifference: 7,
          goalsAgainst: 2,
          goalsFor: 9,
          isCurrentUserClub: false,
          isPromotionZone: true,
          isRelegationZone: false,
          lost: 0,
          played: 4,
          points: 12,
          position: 1,
          won: 4,
        },
        {
          clubId: 'club-1',
          clubName: 'Bejaia FC',
          drawn: 1,
          goalDifference: 3,
          goalsAgainst: 4,
          goalsFor: 7,
          isCurrentUserClub: true,
          isPromotionZone: true,
          isRelegationZone: false,
          lost: 1,
          played: 4,
          points: 7,
          position: 3,
          won: 2,
        },
      ],
    });
    jest.mocked(getMyClubFacilities).mockResolvedValue({
      facilities: {
        boostBalances: [
          { balance: 10, dailyAmount: 1, label: 'Boost attribut', maxPending: 10, pending: 3, type: 'ATTRIBUTE' },
        ],
        budgetMinor: 42_500_000,
        club: { id: 'club-1', name: 'Bejaia FC' },
        facilities: [
          {
            canUpgrade: true,
            category: 'STADIUM',
            description: 'Stade principal',
            effectLabel: 'Capacité 21 500',
            label: 'Stade',
            level: 4,
            maxLevel: 20,
            nextEffectLabel: 'Capacité +1 500',
            sortOrder: 1,
            type: 'STADIUM',
            upgradeCostMinor: 2_400_000,
          },
        ],
        maintenanceMinor: 1_250_000,
      },
    });
    jest.mocked(getMyDivisionNews).mockResolvedValue({
      articles: [
        {
          body: 'La ligue confirme la prochaine réunion de coordination.',
          clubId: 'club-1',
          createdAt: '2026-05-01T12:00:00.000Z',
          divisionId: 'division-1',
          id: 'news-1',
          managerName: 'Manager',
          payload: null,
          source: 'Ligue',
          summary: 'Réunion de la ligue à préparer avant le prochain match.',
          title: 'Réunion de la ligue',
          type: 'MANAGER_TAKEOVER',
        },
      ],
    });
    jest.mocked(getManagerInbox).mockResolvedValue({
      inbox: {
        items: [
          inboxItemFixture('message-1', 'player-morale:p-1', 'Karim Bouali veut quitter le groupe', 'PLAYER_MORALE', 'HIGH', 'Vestiaire'),
          inboxItemFixture('message-2', 'player-raise:p-2', 'Yanis Haddad demande une augmentation', 'PLAYER_RAISE', 'MEDIUM', 'Agent joueur'),
          inboxItemFixture('message-3', 'player-contract:p-3', 'Contrat de Samir Amrane arrive à expiration', 'CONTRACT', 'HIGH', 'Administration'),
          inboxItemFixture('message-4', 'news:news-1', 'Réunion de la ligue', 'NEWS', 'LOW', 'Ligue'),
          inboxItemFixture('message-5', 'player-starting:p-3', 'Samir Amrane veut être titulaire', 'PLAYER_STARTING', 'MEDIUM', 'Vestiaire'),
        ],
        playerCount: 4,
        socialCount: 0,
        unreadCount: 5,
        urgentCount: 2,
      },
    });
    jest.mocked(markManagerInboxRead).mockResolvedValue({
      inbox: {
        items: [
          inboxItemFixture('message-1', 'player-morale:p-1', 'Karim Bouali veut quitter le groupe', 'PLAYER_MORALE', 'HIGH', 'Vestiaire', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-2', 'player-raise:p-2', 'Yanis Haddad demande une augmentation', 'PLAYER_RAISE', 'MEDIUM', 'Agent joueur', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-3', 'player-contract:p-3', 'Contrat de Samir Amrane arrive à expiration', 'CONTRACT', 'HIGH', 'Administration', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-4', 'news:news-1', 'Réunion de la ligue', 'NEWS', 'LOW', 'Ligue', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-5', 'player-starting:p-3', 'Samir Amrane veut être titulaire', 'PLAYER_STARTING', 'MEDIUM', 'Vestiaire', '2026-05-04T12:00:00.000Z'),
        ],
        playerCount: 4,
        socialCount: 0,
        unreadCount: 0,
        urgentCount: 0,
      },
    });
    jest.mocked(respondToManagerInboxMessage).mockResolvedValue({
      inbox: {
        items: [
          inboxItemFixture('message-1', 'player-morale:p-1', 'Karim Bouali veut quitter le groupe', 'PLAYER_MORALE', 'HIGH', 'Vestiaire', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-2', 'player-raise:p-2', 'Yanis Haddad demande une augmentation', 'PLAYER_RAISE', 'MEDIUM', 'Agent joueur', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-3', 'player-contract:p-3', 'Contrat de Samir Amrane arrive à expiration', 'CONTRACT', 'HIGH', 'Administration', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-4', 'news:news-1', 'Réunion de la ligue', 'NEWS', 'LOW', 'Ligue', '2026-05-04T12:00:00.000Z'),
        ],
        playerCount: 3,
        socialCount: 0,
        unreadCount: 0,
        urgentCount: 0,
      },
    });
  });

  it('renders a detailed mail office', async () => {
    render(<ClubManagerMailScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Messagerie')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Dossiers joueurs')).toBeNull();
    expect(screen.queryByText('Actions rapides')).toBeNull();
    expect(await screen.findByText('Réunion de la ligue')).toBeTruthy();
    expect(await screen.findByText('Karim Bouali veut quitter le groupe')).toBeTruthy();
    expect(screen.getByText('Yanis Haddad demande une augmentation')).toBeTruthy();
    expect(screen.getByText('Contrat de Samir Amrane arrive à expiration')).toBeTruthy();
    expect(screen.getByText('Samir Amrane veut être titulaire')).toBeTruthy();
    await waitFor(() => {
      expect(jest.mocked(markManagerInboxRead).mock.calls[0]?.[0]).toEqual({
        messageIds: ['message-1', 'message-2', 'message-3', 'message-4', 'message-5'],
      });
    });
  });

  it('opens an email and lets the manager answer from the mail office', async () => {
    render(<ClubManagerMailScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir mail Samir Amrane veut être titulaire' }));

    expect(await screen.findByTestId('manager-inbox-message-modal')).toBeTruthy();
    expect(screen.getByText('Samir Amrane veut être titulaire - contenu')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Promis!' }));

    await waitFor(() => {
      expect(respondToManagerInboxMessage).toHaveBeenCalledWith({
        action: 'PROMISE_STARTING',
        messageId: 'message-5',
      });
    });
  });

  it('renders a detailed finance office', async () => {
    render(<ClubManagerFinanceScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Finance')).length).toBeGreaterThan(0);
    expect(screen.getByText('Trésorerie')).toBeTruthy();
    expect(screen.getAllByText('Budget club').length).toBeGreaterThan(0);
    expect((await screen.findAllByText('42,5 M DZD')).length).toBeGreaterThan(0);
    expect(screen.getByText('Billetterie')).toBeTruthy();
  });

  it('renders a detailed transfer office', async () => {
    render(<ClubManagerTransfersScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Transfert et recrutement')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Budget recrutement').length).toBeGreaterThan(0);
    expect(screen.getByText('Postes prioritaires')).toBeTruthy();
    expect(screen.getByText('Ailiers rapides')).toBeTruthy();
  });

  it('renders a detailed contract office', async () => {
    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Négociation contrat')).length).toBeGreaterThan(0);
    expect(screen.getByText('Contrats à renouveler')).toBeTruthy();
    expect(screen.getAllByText('Masse salariale').length).toBeGreaterThan(0);
    expect((await screen.findAllByText('1,4 M DZD')).length).toBeGreaterThan(0);
  });

  it('renders a detailed trophies office', async () => {
    render(<ClubManagerTrophiesScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Trophées')).length).toBeGreaterThan(0);
    expect(screen.getByText('Objectifs trophées')).toBeTruthy();
    expect(screen.getAllByText('Championnat').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Coupe Wilaya').length).toBeGreaterThan(0);
  });

  it('renders a detailed achievements office', async () => {
    render(<ClubManagerAchievementsScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Réalisations')).length).toBeGreaterThan(0);
    expect(screen.getByText('Réalisations club')).toBeTruthy();
    expect(screen.getByText('Fondation du club')).toBeTruthy();
    expect(screen.getAllByText('Progression').length).toBeGreaterThan(0);
  });

  it('renders a detailed statistics office', async () => {
    render(<ClubManagerStatisticsScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Statistiques')).length).toBeGreaterThan(0);
    expect(screen.getByText('Tableau statistiques')).toBeTruthy();
    expect(screen.getAllByText('Classement').length).toBeGreaterThan(0);
    expect((await screen.findAllByText('3e')).length).toBeGreaterThan(0);
  });
});

function playerFixture(
  id: string,
  displayName: string,
  position: 'CB' | 'LW' | 'ST',
  overall: number,
  potential: number,
  age: number,
  salaryMinor: number,
  expiresAt: string,
  overrides: Partial<{
    form: number;
    matchesPlayedThisDivisionCycle: number;
    morale: number;
  }> = {},
) {
  return {
    adaptationScore: 70,
    age,
    agePeakBand: 'DEV',
    attributes: {
      agility: overall,
      crossing: overall,
      decisions: overall,
      dribbling: overall,
      finishing: overall,
      handling: overall,
      heading: overall,
      leadership: overall,
      pace: overall,
      passing: overall,
      positioning: overall,
      reflexes: overall,
      setPieces: overall,
      stamina: overall,
      strength: overall,
      tackling: overall,
      technique: overall,
      vision: overall,
      workRate: overall,
    },
    clubId: 'club-1',
    clubName: 'Bejaia FC',
    contract: {
      expiresAt,
      releaseClauseMinor: salaryMinor * 10,
      salaryMinor,
      valueMinor: salaryMinor * 24,
    },
    displayName,
    fatigue: 12,
    form: overrides.form ?? 7,
    id,
    jerseyNumber: 9,
    matchesPlayedThisDivisionCycle: overrides.matchesPlayedThisDivisionCycle ?? 3,
    matchesSincePromotion: null,
    morale: overrides.morale ?? 72,
    overall,
    overallBase: overall,
    overallCurrent: overall,
    personality: 'Ambitieux',
    position,
    potential,
    preferredFoot: 'RIGHT' as const,
    ratingTrendTags: ['stable'],
    status: 'AVAILABLE' as const,
  };
}

function inboxItemFixture(
  id: string,
  fingerprint: string,
  title: string,
  category: 'CONTRACT' | 'NEWS' | 'PLAYER_MORALE' | 'PLAYER_RAISE' | 'PLAYER_STARTING',
  priority: 'HIGH' | 'LOW' | 'MEDIUM',
  source: string,
  readAt: string | null = null,
) {
  return {
    actionLabel: 'Traiter',
    body: `${title} - contenu`,
    category,
    createdAt: '2026-05-04T12:00:00.000Z',
    fingerprint,
    id,
    metadata: null,
    priority,
    readAt,
    resolvedAt: null,
    source,
    summary: 'Message dynamique depuis la BDD.',
    title,
    updatedAt: '2026-05-04T12:00:00.000Z',
  };
}
