import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';

import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMySeason } from '@/features/competitions/api/competitions-api';
import { getMyClubFacilities } from '@/features/facilities/api/facilities-api';
import { simulateNextMatch } from '@/features/matches/api/matches-api';
import { getMyDivisionNews, type LeagueNewsArticle } from '@/features/news/api/news-api';
import { useLeagueNewsSocket } from '@/features/news/api/news-realtime';
import { getManagerInbox, markManagerInboxRead } from '@/features/notifications/manager-inbox-api';
import { getMyTactic } from '@/features/tactics/api/tactics-api';
import { GAME_TAB_BAR_RESERVED_SPACE } from '@/shared/navigation/tab-bar-metrics';

import {
  buildHomeCalendarItems,
  formatHomeMatchStage,
  HomeScreen,
  resolveHomePostMatchConferenceMatch,
  resolveHomeNextMatch,
} from './home-screen';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
  },
}));

jest.mock('@/core/storage/auth-token-storage', () => ({
  authTokenStorage: {
    remove: jest.fn(),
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

jest.mock('@/features/matches/api/matches-api', () => ({
  simulateNextMatch: jest.fn(),
}));

jest.mock('@/features/news/api/news-api', () => ({
  getMyDivisionNews: jest.fn(),
}));

jest.mock('@/features/news/api/news-realtime', () => ({
  useFixtureUpdatesSocket: jest.fn(),
  useLeagueNewsSocket: jest.fn(),
}));

jest.mock('@/features/friends/api/friends-realtime', () => ({
  useFriendsSocket: jest.fn(),
}));

jest.mock('@/features/friends/components/friends-button', () => ({
  FriendsButton: () => null,
}));

jest.mock('@/features/auth/api/auth-api', () => ({
  getCurrentUser: jest.fn().mockResolvedValue({
    user: { id: 'user-1', managerName: 'Test', email: null, emailVerified: true, type: 'REGISTERED', friendCode: 'TESTCODE1', wilaya: null, createdAt: '2026-01-01T00:00:00Z' },
  }),
}));

jest.mock('@/features/notifications/manager-inbox-api', () => {
  const actual = jest.requireActual('@/features/notifications/manager-inbox-api');
  return {
    ...actual,
    getManagerInbox: jest.fn(),
    markManagerInboxRead: jest.fn(),
  };
});

jest.mock('@/features/tactics/api/tactics-api', () => ({
  getMyTactic: jest.fn(),
}));

let testQueryClient: QueryClient | null = null;
let dateNowSpy: jest.SpyInstance<number, []> | null = null;

function createTestQueryClient() {
  return new QueryClient({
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
}

function TestProviders({ children }: PropsWithChildren) {
  testQueryClient = createTestQueryClient();

  return (
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 844, height: 390 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <QueryClientProvider client={testQueryClient}>{children}</QueryClientProvider>
    </SafeAreaProvider>
  );
}

const botManagerNames = [
  'Abdelkader Belaid',
  'Adel Benyamina',
  'Ahmed Bensalah',
  'Ali Benkhelifa',
  'Anis Boudjemaa',
];

const teamScheduledMatches = Array.from({ length: 26 }, (_, index) => {
  const matchday = index + 1;
  const opponent = `Club ${matchday + 1}`;
  const homeIsUser = matchday % 2 !== 0;
  const botManagerName = botManagerNames[index % botManagerNames.length];
  const kickoffSlots = [
    [11, 0],
    [12, 30],
    [14, 0],
    [15, 30],
    [17, 0],
    [18, 30],
    [20, 0],
    [21, 30],
  ] as const;
  const [hour, minute] = matchday === 30 ? [19, 0] : kickoffSlots[index % kickoffSlots.length];

  return {
    awayClubId: homeIsUser ? `club-${matchday + 1}` : 'club-1',
    awayClubName: homeIsUser ? opponent : 'DZ United',
    awayManagerName: homeIsUser ? botManagerName : 'Manager DZ',
    awayScore: null,
    awayStarters: [],
    awayTeamOverall: 62,
    competitionType: 'CHAMPIONSHIP' as const,
    cupRound: null,
    cupRoundName: null,
    homeClubId: homeIsUser ? 'club-1' : `club-${matchday + 1}`,
    homeClubName: homeIsUser ? 'DZ United' : opponent,
    homeManagerName: homeIsUser ? 'Manager DZ' : botManagerName,
    homeScore: null,
    homeStarters: [],
    homeTeamOverall: 66,
    id: `fixture-${matchday}`,
    isCurrentUserMatch: true,
    matchday,
    playedAt: null,
    scheduledAt: new Date(Date.UTC(2026, 4, matchday <= 13 ? matchday + 5 : matchday + 8, hour, minute, 0)).toISOString(),
    stats: null,
    status: 'SCHEDULED' as const,
    substitutions: [],
    summaryEvents: [],
  };
});
const scheduledMatches = [
  ...teamScheduledMatches,
  {
    ...teamScheduledMatches[5],
    awayClubId: 'club-cup-away',
    awayClubName: 'Coupe Est',
    awayManagerName: 'Manager Coupe',
    competitionType: 'WILAYA_CUP' as const,
    cupRound: 1,
    cupRoundName: 'Tour 1',
    homeClubId: 'club-1',
    homeClubName: 'DZ United',
    homeManagerName: 'Manager DZ',
    id: 'wilaya-cup-home-row',
    isCurrentUserMatch: true,
    matchday: 6,
    scheduledAt: '2026-05-11T13:00:00.000Z',
  },
  {
    ...teamScheduledMatches[15],
    awayClubId: 'club-neutral-2',
    awayClubName: 'Neutral Est',
    awayManagerName: 'Adel Benyamina',
    awayTeamOverall: 61,
    homeClubId: 'club-neutral-1',
    homeClubName: 'Neutral Ouest',
    homeManagerName: 'Ahmed Bensalah',
    homeTeamOverall: 61,
    id: 'neutral-fixture-16',
    isCurrentUserMatch: false,
    matchday: 16,
  },
];

const standings = Array.from({ length: 14 }, (_, index) => ({
  clubId: index === 3 ? 'club-1' : `club-${index + 2}`,
  clubName: index === 3 ? 'DZ United' : `Club ${index + 1}`,
  drawn: index % 2,
  goalDifference: 18 - index,
  goalsAgainst: 10 + index,
  goalsFor: 28 - index,
  isCurrentUserClub: index === 3,
  isPromotionZone: index < 3,
  isRelegationZone: false,
  lost: Math.floor(index / 5),
  played: 9,
  points: 32 - index,
  position: index + 1,
  won: 8 - Math.min(index, 6),
}));

const newsArticles = Array.from({ length: 21 }, (_, index) => ({
  body: `Article complet ${index + 1}`,
  clubId: 'club-1',
  createdAt: new Date(Date.UTC(2026, 4, 1, 9, 30 - index, 0)).toISOString(),
  divisionId: 'division-1',
  id: `article-${index + 1}`,
  managerName: 'Manager DZ',
  payload: null,
  source: 'El Heddaf',
  summary: `Résumé ${index + 1}`,
  title: `Actu ${index + 1}`,
  type: index === 0 ? 'INTERVIEW_MANAGER' : 'PLAYER_MOTM',
})) satisfies LeagueNewsArticle[];

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    dateNowSpy = jest.spyOn(Date, 'now').mockReturnValue(Date.UTC(2026, 4, 6, 9, 0, 0));
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.mocked(getMySeason).mockResolvedValue({
      currentMatchday: 1,
      division: {
        clubCount: 14,
        code: 'wilaya-16-season-2026-g1',
        id: 'division-1',
        level: 'WILAYA',
        name: 'Ligue Wilaya Alger — Groupe 1',
        regionName: 'Nord-Centre',
        sector: 'NORD',
        wilayaName: 'Alger',
      },
      nextMatch: scheduledMatches[0],
      recentForm: ['V', 'N', 'D', 'V', 'V'],
      scheduledMatches,
      season: {
        code: 'season-2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings,
    });
    jest.mocked(getMyTactic).mockResolvedValue({
      tactic: {
        club: {
          id: 'club-1',
          name: 'DZ United',
          players: [],
          teamOverall: 77,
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
        instructions: [],
        slots: [],
      },
    });
    jest.mocked(simulateNextMatch).mockResolvedValue({
      events: [],
      fixtureId: 'fixture-1',
      matchId: 'match-1',
      matchday: 1,
      playerRatings: [],
      score: {
        away: 1,
        home: 2,
      },
      stats: {
        away: {
          fouls: 12,
          injuries: 0,
          possession: 47,
          redCards: 0,
          shots: 7,
          shotsOnTarget: 3,
          xG: 0.9,
          yellowCards: 2,
        },
        home: {
          fouls: 9,
          injuries: 0,
          possession: 53,
          redCards: 0,
          shots: 13,
          shotsOnTarget: 6,
          xG: 1.8,
          yellowCards: 1,
        },
      },
    });
    jest.mocked(getMyDivisionNews).mockResolvedValue({
      articles: newsArticles,
    });
    jest.mocked(getMyClubFacilities).mockResolvedValue({
      facilities: {
        boostBalances: [
          {
            balance: 8,
            dailyAmount: 4,
            label: 'Boost moral',
            pending: 0,
            type: 'MORALE',
          },
          {
            balance: 5,
            dailyAmount: 5,
            label: 'Boost attribut',
            pending: 0,
            type: 'ATTRIBUTE',
          },
          {
            balance: 6,
            dailyAmount: 3,
            label: 'Boost fatigue',
            pending: 2,
            type: 'FATIGUE',
          },
          {
            balance: 4,
            dailyAmount: 3,
            label: 'Boost soins',
            pending: 1,
            type: 'CARE',
          },
        ],
        budgetMinor: 42_500_000,
        club: {
          id: 'club-1',
          name: 'DZ United',
        },
        facilities: [],
        maintenanceMinor: 1_250_000,
      },
    });
    jest.mocked(getManagerInbox).mockResolvedValue({
      inbox: {
        items: [
          homeInboxItemFixture('message-1', 'player-morale:p-1', 'Karim Bouali veut quitter le groupe', 'PLAYER_MORALE', 'HIGH'),
          homeInboxItemFixture('message-2', 'player-raise:p-2', 'Yanis Haddad demande une augmentation', 'PLAYER_RAISE', 'MEDIUM'),
          homeInboxItemFixture('message-3', 'player-contract:p-3', 'Contrat de Samir Amrane arrive à expiration', 'CONTRACT', 'HIGH'),
        ],
        playerCount: 3,
        socialCount: 0,
        unreadCount: 3,
        urgentCount: 2,
      },
    });
    jest.mocked(markManagerInboxRead).mockResolvedValue({
      inbox: {
        items: [
          homeInboxItemFixture('message-1', 'player-morale:p-1', 'Karim Bouali veut quitter le groupe', 'PLAYER_MORALE', 'HIGH', '2026-05-04T12:00:00.000Z'),
          homeInboxItemFixture('message-2', 'player-raise:p-2', 'Yanis Haddad demande une augmentation', 'PLAYER_RAISE', 'MEDIUM', '2026-05-04T12:00:00.000Z'),
          homeInboxItemFixture('message-3', 'player-contract:p-3', 'Contrat de Samir Amrane arrive à expiration', 'CONTRACT', 'HIGH', '2026-05-04T12:00:00.000Z'),
        ],
        playerCount: 3,
        socialCount: 0,
        unreadCount: 0,
        urgentCount: 0,
      },
    });
  });

  afterEach(() => {
    dateNowSpy?.mockRestore();
    dateNowSpy = null;
    testQueryClient?.clear();
    testQueryClient = null;
  });

  it('renders the game menu for the created club', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    expect(screen.getByTestId('home-background')).toBeTruthy();
    const dashboardContent = screen.getByTestId('home-dashboard-content');
    expect(dashboardContent.props.contentContainerStyle).toBeUndefined();
    expect(StyleSheet.flatten(dashboardContent.props.style)).toEqual(
      expect.objectContaining({
        height: '100%',
        overflow: 'hidden',
        width: '100%',
      }),
    );
    expect(StyleSheet.flatten(dashboardContent.props.style)?.paddingBottom).toBeGreaterThanOrEqual(
      GAME_TAB_BAR_RESERVED_SPACE - 16,
    );
    expect(screen.getByText('Accueil')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Rafraichir' })).toBeNull();
    expect((await screen.findAllByText('DZ United')).length).toBeGreaterThan(0);
    expect(screen.getByTestId('home-main-grid')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('home-main-grid').props.style)).toEqual(
      expect.objectContaining({
        alignItems: 'stretch',
        flex: 1,
      }),
    );
    expect(screen.getByText('Prochain match')).toBeTruthy();
    expect(screen.getByText('Raccourcis')).toBeTruthy();
    expect(screen.getByText('Calendrier équipe')).toBeTruthy();
    expect(screen.getByText('Actualités')).toBeTruthy();
    expect(await screen.findByText('Actu 1')).toBeTruthy();
    expect(screen.getByText('Actu 10')).toBeTruthy();
    expect(screen.getByText('Actu 20')).toBeTruthy();
    expect(screen.queryByText('Actu 21')).toBeNull();
    expect(screen.getByTestId('home-news-scroll')).toBeTruthy();
    expect(screen.getByText('3V - 1N - 1D')).toBeTruthy();
    expect(screen.queryByText('Résumé effectif')).toBeNull();
    expect(await screen.findByText('Note XI')).toBeTruthy();
    expect(await screen.findByText('77')).toBeTruthy();
    expect(await screen.findByTestId('home-boost-balances')).toBeTruthy();
    expect(screen.getByLabelText('Boost moral: 8')).toBeTruthy();
    expect(screen.getByLabelText('Boost attribut: 5')).toBeTruthy();
    expect(screen.getByLabelText('Boost fatigue: 6')).toBeTruthy();
    expect(screen.getByLabelText('Boost soins: 4')).toBeTruthy();
    expect(screen.getByTestId('home-boost-pending-FATIGUE')).toBeTruthy();
    expect(screen.getByText('+2')).toBeTruthy();
    expect(screen.getByTestId('home-boost-pending-CARE')).toBeTruthy();
    expect(screen.getByText('+1')).toBeTruthy();
    expect(screen.getByTestId('home-boost-icon-MORALE').props.source).toBeTruthy();
    expect(screen.getByTestId('home-boost-icon-ATTRIBUTE').props.source).toBeTruthy();
    expect(screen.getByTestId('home-boost-icon-FATIGUE').props.source).toBeTruthy();
    expect(screen.getByTestId('home-boost-icon-CARE').props.source).toBeTruthy();
    expect(screen.getByText(/Saison 2026/)).toBeTruthy();
    expect(screen.getAllByText('Ligue Wilaya Alger — Groupe 1').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Journée/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('DZ United - Club 2').length).toBeGreaterThan(0);
    expect(screen.getByTestId('home-next-match-date-time')).toBeTruthy();
    expect(screen.getByText('6 mai 2026 • 12h')).toBeTruthy();
    expect(screen.getByTestId('home-ranking-scroll')).toBeTruthy();
    expect(screen.getByText('Club 14')).toBeTruthy();
    expect(screen.getByTestId('home-calendar-scroll')).toBeTruthy();
    expect(screen.getByText('Jour 1')).toBeTruthy();
    expect(screen.getByText('6 mai 2026')).toBeTruthy();
    expect(screen.getByText('10 mai 2026')).toBeTruthy();
    expect(screen.getAllByText('12h').length).toBeGreaterThan(0);
    expect(screen.getAllByText('13h30').length).toBeGreaterThan(0);
    expect(screen.queryByText('Neutral Ouest - Neutral Est')).toBeNull();
    expect(screen.getByText('Jour 14')).toBeTruthy();
    expect(screen.getByText('Jour 17')).toBeTruthy();
    expect(screen.getByText('Jour 39')).toBeTruthy();
    expect(screen.getByText('Journée 26')).toBeTruthy();
    expect(screen.getAllByText('Vacances')).toHaveLength(13);
    expect(screen.getAllByText('Recrutement ouvert')).toHaveLength(13);
    expect(screen.getAllByText('Programmé').length).toBeGreaterThan(0);
    expect(screen.getByText('DZ United - Coupe Est')).toBeTruthy();
    const cupCalendarRowStyle = StyleSheet.flatten(screen.getByTestId('home-calendar-match-wilaya-cup-home-row').props.style);
    expect(cupCalendarRowStyle).toEqual(
      expect.objectContaining({
        backgroundColor: expect.stringContaining('168,85,247'),
      }),
    );
    expect(screen.getByRole('button', { name: 'Conférence de presse' })).toBeTruthy();
    await waitFor(() => {
      expect(useLeagueNewsSocket).toHaveBeenCalledWith('division-1', expect.any(Function));
    });

    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir fiche match DZ United - Club 2' }));
    expect(await screen.findByText('Fiche rencontre')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Fermer la fiche rencontre' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Fermer la fiche rencontre' }));

    fireEvent.press(screen.getByRole('button', { name: 'Conférence de presse' }));

    expect(router.push).toHaveBeenCalledWith('/match');
    expect(simulateNextMatch).not.toHaveBeenCalled();
  });

  it('opens the club profile from the home ranking table', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir fiche club Club 1' }));

    expect(router.push).toHaveBeenCalledWith('/club/profile/club-2');
  });

  it('keeps the home next match on the manager club unplayed matchday', async () => {
    jest.mocked(getMySeason).mockResolvedValueOnce({
      currentMatchday: 1,
      division: {
        clubCount: 14,
        code: 'wilaya-16-season-2026-g1',
        id: 'division-1',
        level: 'WILAYA',
        name: 'Ligue Wilaya Alger — Groupe 1',
        regionName: 'Nord-Centre',
        sector: 'NORD',
        wilayaName: 'Alger',
      },
      nextMatch: teamScheduledMatches[1],
      recentForm: [],
      scheduledMatches: teamScheduledMatches.slice(0, 2),
      season: {
        code: 'season-2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings,
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    expect(await screen.findByRole('button', { name: 'Ouvrir fiche match DZ United - Club 2' })).toBeTruthy();
    expect(screen.getAllByText('Journée 1').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Ouvrir fiche match Club 3 - DZ United' })).toBeNull();
  });

  it('keeps home calendar breaks unique when a full league calendar is passed', () => {
    const items = buildHomeCalendarItems([
      teamScheduledMatches[12],
      teamScheduledMatches[13],
      {
        ...teamScheduledMatches[13],
        id: 'neutral-duplicate-return-start',
        isCurrentUserMatch: false,
      },
    ]);

    expect(items.filter((item) => item.type === 'break' && item.id.startsWith('mid-season-'))).toHaveLength(3);
  });

  it('places accepted friendly matches in the calendar and next-match slot by kickoff time', () => {
    const leagueMatch = {
      ...teamScheduledMatches[0],
      id: 'league-after-friendly',
      scheduledAt: '2026-05-12T19:00:00.000Z',
    };
    const friendlyMatch = {
      ...teamScheduledMatches[0],
      awayClubId: 'friend-club',
      awayClubName: 'Ami FC',
      awayManagerName: 'Manager Ami',
      competitionType: 'FRIENDLY' as const,
      cupRound: null,
      cupRoundName: null,
      id: 'friendly-before-league',
      matchday: -1,
      scheduledAt: '2026-05-06T20:30:00.000Z',
    };

    const nextMatch = resolveHomeNextMatch([leagueMatch, friendlyMatch], leagueMatch, 1);
    const calendarItems = buildHomeCalendarItems([friendlyMatch]);

    expect(nextMatch?.id).toBe('friendly-before-league');
    expect(formatHomeMatchStage(friendlyMatch)).toBe('Amical');
    expect(calendarItems[0]).toEqual(expect.objectContaining({ dayNumber: 1, match: friendlyMatch }));
  });

  it('shows Amical instead of a day number on friendly calendar rows', async () => {
    const friendlyMatch = {
      ...teamScheduledMatches[0],
      awayClubId: 'friend-club',
      awayClubName: 'Ami FC',
      awayManagerName: 'Manager Ami',
      competitionType: 'FRIENDLY' as const,
      cupRound: null,
      cupRoundName: null,
      homeClubId: 'club-1',
      homeClubName: 'DZ United',
      homeManagerName: 'Manager DZ',
      id: 'friendly-calendar-row',
      isCurrentUserMatch: true,
      matchday: -1,
      scheduledAt: '2026-05-06T20:30:00.000Z',
    };

    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });
    jest.mocked(getMySeason).mockResolvedValueOnce({
      currentMatchday: 1,
      division: {
        clubCount: 14,
        code: 'wilaya-16-season-2026-g1',
        id: 'division-1',
        level: 'WILAYA',
        name: 'Ligue Wilaya Alger — Groupe 1',
        regionName: 'Nord-Centre',
        sector: 'NORD',
        wilayaName: 'Alger',
      },
      nextMatch: friendlyMatch,
      recentForm: [],
      scheduledMatches: [friendlyMatch],
      season: {
        code: 'season-2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings,
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    const row = await screen.findByTestId('home-calendar-match-friendly-calendar-row');
    expect(within(row).queryByText('Jour 1')).toBeNull();
    expect(within(row).getAllByText('Amical')).toHaveLength(2);
  });

  it('keeps the next match card aligned above the press conference buttons', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Prochain match')).toBeTruthy();
    const matchCardStyle = StyleSheet.flatten(screen.getByTestId('home-next-match-card').props.style);
    const matchContentStyle = StyleSheet.flatten(screen.getByTestId('home-next-match-content').props.style);
    const actionsStyle = StyleSheet.flatten(screen.getByTestId('home-next-match-actions').props.style);

    expect(matchCardStyle.height).toBeGreaterThanOrEqual(48);
    expect(matchContentStyle.justifyContent).toBe('flex-end');
    expect(actionsStyle.alignItems).toBe('center');
  });

  it('keeps the post-match conference action compact in the next match panel', async () => {
    const playedAt = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const postMatch = {
      ...teamScheduledMatches[0],
      awayScore: 1,
      homeScore: 2,
      id: 'post-match-conference-fixture',
      playedAt,
      status: 'PLAYED' as const,
    };

    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });
    jest.mocked(getMySeason).mockResolvedValueOnce({
      currentMatchday: 1,
      division: {
        clubCount: 14,
        code: 'wilaya-16-season-2026-g1',
        id: 'division-1',
        level: 'WILAYA',
        name: 'Ligue Wilaya Alger — Groupe 1',
        regionName: 'Nord-Centre',
        sector: 'NORD',
        wilayaName: 'Alger',
      },
      nextMatch: teamScheduledMatches[1],
      recentForm: [],
      scheduledMatches: [postMatch, teamScheduledMatches[1]],
      season: {
        code: 'season-2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings,
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    const actionText = await screen.findByText('Conférence après match');
    expect(actionText.props.numberOfLines).toBe(1);
    expect(actionText.props.adjustsFontSizeToFit).toBe(true);
    expect(actionText.props.minimumFontScale).toBeLessThanOrEqual(0.72);
  });

  it('keeps a finished match in the next match card until midnight when no later same-day match exists', () => {
    const playedMatch = {
      ...teamScheduledMatches[0],
      awayScore: 1,
      homeScore: 2,
      id: 'played-before-midnight',
      playedAt: '2026-05-10T14:00:00.000Z',
      status: 'PLAYED' as const,
    };
    const nextDayMatch = {
      ...teamScheduledMatches[1],
      id: 'next-day-fixture',
      scheduledAt: '2026-05-11T19:00:00.000Z',
    };

    expect(resolveHomePostMatchConferenceMatch([playedMatch, nextDayMatch], new Date('2026-05-10T21:30:00.000Z').getTime())?.id).toBe('played-before-midnight');
    expect(resolveHomePostMatchConferenceMatch([playedMatch, nextDayMatch], new Date('2026-05-10T23:01:00.000Z').getTime())).toBeNull();
  });

  it('limits post-match conference to one hour when another match is scheduled later the same day', () => {
    const playedMatch = {
      ...teamScheduledMatches[0],
      awayScore: 1,
      homeScore: 2,
      id: 'played-before-same-day-fixture',
      playedAt: '2026-05-10T14:00:00.000Z',
      status: 'PLAYED' as const,
    };
    const laterSameDayMatch = {
      ...teamScheduledMatches[1],
      id: 'later-same-day-fixture',
      scheduledAt: '2026-05-10T19:00:00.000Z',
    };

    expect(resolveHomePostMatchConferenceMatch([playedMatch, laterSameDayMatch], new Date('2026-05-10T14:45:00.000Z').getTime())?.id).toBe('played-before-same-day-fixture');
    expect(resolveHomePostMatchConferenceMatch([playedMatch, laterSameDayMatch], new Date('2026-05-10T15:01:00.000Z').getTime())).toBeNull();
  });

  it('adds realtime league news at the top of the home feed', async () => {
    let onArticle: ((article: LeagueNewsArticle) => void) | undefined;
    jest.mocked(useLeagueNewsSocket).mockImplementation((divisionId, callback) => {
      if (divisionId === 'division-1') {
        onArticle = callback;
      }
    });
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Actu 1')).toBeTruthy();

    act(() => {
      onArticle?.({
        body: 'Article temps réel',
        clubId: 'club-1',
        createdAt: '2026-05-01T10:00:00.000Z',
        divisionId: 'division-1',
        id: 'article-live',
        managerName: 'Journal DZ',
        payload: null,
        source: 'El Heddaf',
        summary: 'Résumé temps réel',
        title: 'Flash El Heddaf en direct',
        type: 'PLAYER_MOTM',
      });
    });

    expect(await screen.findByText('Flash El Heddaf en direct')).toBeTruthy();
  });

  it('opens the full article from the news feed', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir article Actu 1' }));

    expect(await screen.findByTestId('home-article-modal')).toBeTruthy();
    expect(screen.getByText('Résumé 1')).toBeTruthy();
    expect(screen.getByText('Article complet 1')).toBeTruthy();
    expect(screen.getByText('Article El Heddaf')).toBeTruthy();
  });

  it('opens dynamic manager notifications from the home bell', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: /Notifications/ }));

    expect(await screen.findByTestId('manager-notifications-modal')).toBeTruthy();
    expect(screen.getByText('Notifications manager')).toBeTruthy();
    expect(screen.getByText('Karim Bouali veut quitter le groupe')).toBeTruthy();
    expect(screen.getByText('Yanis Haddad demande une augmentation')).toBeTruthy();
    expect(screen.getByText('Contrat de Samir Amrane arrive à expiration')).toBeTruthy();
    await waitFor(() => {
      expect(jest.mocked(markManagerInboxRead).mock.calls[0]?.[0]).toEqual({
        messageIds: ['message-1', 'message-2', 'message-3'],
      });
    });
  });

  it('opens a complete match sheet from the next match and calendar rows', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir fiche match DZ United - Club 2' }));

    expect(await screen.findByText('Fiche rencontre')).toBeTruthy();
    expect(screen.getAllByText('DZ United - Club 2').length).toBeGreaterThan(1);
    expect(screen.getAllByText('Journée 1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('6 mai 2026').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Fermer la fiche rencontre' })).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Fermer la fiche rencontre' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir fiche calendrier Club 3 - DZ United' }));

    expect(await screen.findByText('Fiche rencontre')).toBeTruthy();
    expect(screen.getAllByText('Club 3 - DZ United').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Journée 2').length).toBeGreaterThan(0);
    expect(screen.getAllByText('7 mai 2026').length).toBeGreaterThan(0);
  });

  it('opens a club profile from a team inside the match sheet', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });

    render(<HomeScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir fiche match DZ United - Club 2' }));
    expect(await screen.findByText('Fiche rencontre')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir fiche club Club 2 depuis la fiche match' }));

    expect(router.push).toHaveBeenCalledWith('/club/profile/club-2');
  });

  it('keeps the disconnect action accessible from the compact dashboard', async () => {
    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        city: 'Kouba',
        crestId: 'crest-01',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'DZ United',
        needsInterview: false,
        stadiumName: 'Stade DZ',
        ultrasName: 'Ultras DZ',
        wilaya: 'Alger',
      },
    });
    jest.mocked(authTokenStorage.remove).mockResolvedValue(undefined);

    render(<HomeScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Déconnexion' }));

    await waitFor(() => {
      expect(authTokenStorage.remove).toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/login');
    });
  });
});

function homeInboxItemFixture(
  id: string,
  fingerprint: string,
  title: string,
  category: 'CONTRACT' | 'PLAYER_MORALE' | 'PLAYER_RAISE',
  priority: 'HIGH' | 'MEDIUM',
  readAt: string | null = null,
) {
  return {
    actionLabel: 'Traiter',
    body: `${title} - détail manager`,
    category,
    createdAt: '2026-05-04T12:00:00.000Z',
    fingerprint,
    id,
    metadata: null,
    priority,
    readAt,
    resolvedAt: null,
    source: category === 'CONTRACT' ? 'Administration' : 'Vestiaire',
    summary: 'Message généré depuis la base.',
    title,
    updatedAt: '2026-05-04T12:00:00.000Z',
  };
}
