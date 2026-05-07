import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';

import { getMySeason } from '@/features/competitions/api/competitions-api';

import { StandingsScreen } from './standings-screen';

jest.mock('@/features/competitions/api/competitions-api', () => ({
  getMySeason: jest.fn(),
}));

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
  },
}));

jest.mock('@/features/news/api/news-realtime', () => ({
  useFixtureUpdatesSocket: jest.fn(),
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

describe('StandingsScreen', () => {
  const standings = Array.from({ length: 14 }, (_, index) => ({
    clubId: `club-${index + 1}`,
    clubName: index === 0 ? 'Alger United' : index === 1 ? 'JS Kabylie' : `Club ${index + 1}`,
    drawn: index % 3,
    goalDifference: 15 - index,
    goalsAgainst: 13 + index,
    goalsFor: 28 - index,
    isCurrentUserClub: index === 3,
    isPromotionZone: false,
    isRelegationZone: index >= 12,
    lost: Math.floor(index / 5),
    played: 18,
    points: 40 - index,
    position: index + 1,
    won: 12 - Math.min(index, 8),
  }));

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.mocked(getMySeason).mockResolvedValue({
      currentMatchday: 20,
      division: {
        clubCount: 14,
        code: 'national1-season-2026',
        id: 'division-1',
        level: 'NATIONAL1',
        name: 'Ligue Nationale 1',
        regionName: null,
        sector: null,
        wilayaName: null,
      },
      nextMatch: null,
      recentForm: [],
      scheduledMatches: [
        {
          awayClubId: 'club-6',
          awayClubName: 'Club 6',
          awayManagerName: 'Manager 6',
          awayScore: 0,
          awayStarters: [],
          awayTeamOverall: 60,
          competitionType: 'CHAMPIONSHIP',
          cupRound: null,
          cupRoundName: null,
          homeClubId: 'club-5',
          homeClubName: 'Club 5',
          homeManagerName: 'Manager 5',
          homeScore: 0,
          homeStarters: [],
          homeTeamOverall: 61,
          id: 'fixture-1-old',
          isCurrentUserMatch: false,
          matchday: 1,
          playedAt: '2026-05-06T20:45:00.000Z',
          scheduledAt: '2026-05-06T19:00:00.000Z',
          stats: {
            away: {
              fouls: 10,
              injuries: 0,
              possession: 49,
              redCards: 0,
              shots: 7,
              shotsOnTarget: 2,
              xG: 0.7,
              yellowCards: 1,
            },
            home: {
              fouls: 8,
              injuries: 0,
              possession: 51,
              redCards: 0,
              shots: 9,
              shotsOnTarget: 3,
              xG: 0.9,
              yellowCards: 1,
            },
          },
          status: 'PLAYED',
          substitutions: [],
          summaryEvents: [],
        },
        {
          awayClubId: 'club-2',
          awayClubName: 'JS Kabylie',
          awayManagerName: 'Lyes Rahmani',
          awayScore: 1,
          awayStarters: [
            {
              displayName: 'Samir Boukhelifa',
              id: 'away-starter-1',
              jerseyNumber: 7,
              overall: 70,
              position: 'RW',
            },
          ],
          awayTeamOverall: 68,
          competitionType: 'CHAMPIONSHIP',
          cupRound: null,
          cupRoundName: null,
          homeClubId: 'club-4',
          homeClubName: 'Alger United',
          homeManagerName: 'Yanis Manager',
          homeScore: 2,
          homeStarters: [
            {
              displayName: 'Nadir Mansouri',
              id: 'home-starter-1',
              jerseyNumber: 10,
              overall: 73,
              position: 'AM',
            },
          ],
          homeTeamOverall: 71,
          id: 'fixture-20-user',
          isCurrentUserMatch: true,
          matchday: 20,
          playedAt: '2026-05-25T20:48:00.000Z',
          scheduledAt: '2026-05-25T19:00:00.000Z',
          stats: {
            away: {
              fouls: 12,
              injuries: 0,
              possession: 44,
              redCards: 0,
              shots: 8,
              shotsOnTarget: 3,
              xG: 1,
              yellowCards: 2,
            },
            home: {
              fouls: 9,
              injuries: 0,
              possession: 56,
              redCards: 0,
              shots: 14,
              shotsOnTarget: 6,
              xG: 1.9,
              yellowCards: 1,
            },
          },
          status: 'PLAYED',
          substitutions: [],
          summaryEvents: [
            {
              clubId: 'club-4',
              description: "Alger United prend l'avantage.",
              minute: 78,
              type: 'GOAL',
            },
          ],
        },
        {
          awayClubId: 'club-7',
          awayClubName: 'Club 7',
          awayManagerName: 'Manager 7',
          awayScore: null,
          awayStarters: [],
          awayTeamOverall: 62,
          competitionType: 'CHAMPIONSHIP',
          cupRound: null,
          cupRoundName: null,
          homeClubId: 'club-8',
          homeClubName: 'Club 8',
          homeManagerName: 'Manager 8',
          homeScore: null,
          homeStarters: [],
          homeTeamOverall: 62,
          id: 'fixture-21-next',
          isCurrentUserMatch: false,
          matchday: 21,
          playedAt: null,
          scheduledAt: '2026-05-26T19:00:00.000Z',
          stats: null,
          status: 'SCHEDULED',
          substitutions: [],
          summaryEvents: [],
        },
        {
          awayClubId: 'club-10',
          awayClubName: 'Club 10',
          awayManagerName: 'Manager 10',
          awayScore: null,
          awayStarters: [],
          awayTeamOverall: 62,
          competitionType: 'ALGERIA_CUP',
          cupRound: 1,
          cupRoundName: 'Tour 1',
          homeClubId: 'club-4',
          homeClubName: 'Alger United',
          homeManagerName: 'Yanis Manager',
          homeScore: null,
          homeStarters: [],
          homeTeamOverall: 71,
          id: 'algeria-cup-fixture-1',
          isCurrentUserMatch: true,
          matchday: 6,
          playedAt: null,
          scheduledAt: '2026-05-11T13:00:00.000Z',
          stats: null,
          status: 'SCHEDULED',
          substitutions: [],
          summaryEvents: [],
        },
        {
          awayClubId: 'club-12',
          awayClubName: 'Club 12',
          awayManagerName: 'Manager 12',
          awayScore: null,
          awayStarters: [],
          awayTeamOverall: 60,
          competitionType: 'ALGERIA_CUP',
          cupRound: 1,
          cupRoundName: 'Tour 1',
          homeClubId: 'club-11',
          homeClubName: 'Club 11',
          homeManagerName: 'Manager 11',
          homeScore: null,
          homeStarters: [],
          homeTeamOverall: 61,
          id: 'algeria-cup-fixture-neutral',
          isCurrentUserMatch: false,
          matchday: 6,
          playedAt: null,
          scheduledAt: '2026-05-11T19:00:00.000Z',
          stats: null,
          status: 'SCHEDULED',
          substitutions: [],
          summaryEvents: [],
        },
        {
          awayClubId: 'friend-club',
          awayClubName: 'Ami FC',
          awayManagerName: 'Manager Ami',
          awayScore: null,
          awayStarters: [],
          awayTeamOverall: 63,
          competitionType: 'FRIENDLY',
          cupRound: null,
          cupRoundName: null,
          homeClubId: 'club-4',
          homeClubName: 'Alger United',
          homeManagerName: 'Yanis Manager',
          homeScore: null,
          homeStarters: [],
          homeTeamOverall: 71,
          id: 'friendly-fixture-1',
          isCurrentUserMatch: true,
          matchday: -1,
          playedAt: null,
          scheduledAt: '2026-05-10T20:30:00.000Z',
          stats: null,
          status: 'SCHEDULED',
          substitutions: [],
          summaryEvents: [],
        },
      ],
      season: {
        code: 'season-2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings,
    });
  });

  it('renders the full standings dashboard layout', async () => {
    render(<StandingsScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Classements')).toBeTruthy();
    expect((await screen.findAllByText('Ligue Nationale 1')).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Saison 2026')).toBeTruthy();
    expect(screen.getAllByText('Journée 20').length).toBeGreaterThan(0);
    expect(screen.getByText("Dernière mise à jour : Aujourd'hui, 09:30")).toBeTruthy();
    expect((await screen.findAllByText('Classement')).length).toBeGreaterThan(0);
    expect(screen.getByTestId('standings-tabs')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Classement' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Meilleurs buteurs' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Meilleurs passeurs' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cartons' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Notes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Rencontres' })).toBeTruthy();
    expect(screen.getByTestId('standings-table-scroll')).toBeTruthy();
    expect(screen.getAllByText('Alger United').length).toBeGreaterThan(0);
    expect(screen.getAllByText('JS Kabylie').length).toBeGreaterThan(0);
    expect(screen.getByText('Club 14')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Meilleurs buteurs' }));

    expect(screen.getByText('JOUEUR')).toBeTruthy();
    expect(screen.getByText('BUTS')).toBeTruthy();
    expect(screen.getByTestId('standings-zero-stats')).toBeTruthy();
    expect(screen.getByText('Aucune statistique enregistrée')).toBeTruthy();
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.queryByText('H. Benyahia')).toBeNull();

    const contentStyle = StyleSheet.flatten(screen.getByTestId('standings-content').props.style);
    expect(contentStyle).toEqual(
      expect.objectContaining({
        height: '100%',
        overflow: 'hidden',
        width: '100%',
      }),
    );
    expect(StyleSheet.flatten(screen.getByTestId('standings-main-grid').props.style)).toEqual(
      expect.objectContaining({
        flex: 1,
        flexDirection: 'column',
      }),
    );
  });

  it('opens the club profile when pressing a standings row', async () => {
    render(<StandingsScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir fiche club JS Kabylie' }));

    expect(router.push).toHaveBeenCalledWith('/club/profile/club-2');
  });

  it('shows the match calendar tab and opens a complete match sheet', async () => {
    render(<StandingsScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Rencontres' }));

    expect(screen.getByTestId('matches-calendar-scroll')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('matchday-grid-20').props.style)).toEqual(
      expect.objectContaining({
        flexDirection: 'row',
        flexWrap: 'wrap',
      }),
    );
    expect(screen.getAllByText('Journée 20').length).toBeGreaterThan(0);
    expect(screen.getByTestId('current-team-fixture-fixture-20-user')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId('current-team-fixture-fixture-20-user').props.style)).toEqual(
      expect.objectContaining({
        backgroundColor: expect.stringContaining('255,193,7'),
      }),
    );
    expect(StyleSheet.flatten(screen.getByTestId('fixture-status-fixture-21-next').props.style)).toEqual(
      expect.objectContaining({
        flexShrink: 0,
        minWidth: expect.any(Number),
      }),
    );
    expect(screen.getAllByText('À venir').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Alger United').length).toBeGreaterThan(0);
    expect(screen.getAllByText('JS Kabylie').length).toBeGreaterThan(0);
    expect(screen.getByText('2 - 1')).toBeTruthy();

    fireEvent.press(screen.getByTestId('current-team-fixture-fixture-20-user'));

    expect(screen.getByText('Fiche rencontre')).toBeTruthy();
    expect(screen.getByText('Compétition')).toBeTruthy();
    expect(screen.getAllByText('Ligue Nationale 1').length).toBeGreaterThan(0);
    expect(screen.getByText('Manager Alger United')).toBeTruthy();
    expect(screen.getAllByText('Yanis Manager').length).toBeGreaterThan(0);
    expect(screen.getByText('Manager JS Kabylie')).toBeTruthy();
    expect(screen.getAllByText('Lyes Rahmani').length).toBeGreaterThan(0);
    expect(screen.getByText('Terminé')).toBeTruthy();
    expect(screen.getByText('Possession')).toBeTruthy();
    expect(screen.getByText('56%')).toBeTruthy();
    expect(screen.getByText('44%')).toBeTruthy();
    expect(screen.getByText('Titulaires Alger United')).toBeTruthy();
    expect(screen.getByText('Titulaires JS Kabylie')).toBeTruthy();
    expect(screen.getAllByText('Nadir Mansouri').length).toBeGreaterThan(0);
    expect(screen.getByText('Samir Boukhelifa')).toBeTruthy();
    expect(screen.getByText('Homme du match')).toBeTruthy();
    expect(screen.getByText('Événements clés')).toBeTruthy();
    expect(screen.getByText("Alger United prend l'avantage.")).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir fiche club JS Kabylie depuis la fiche match' }));

    expect(router.push).toHaveBeenCalledWith('/club/profile/club-2');
  });

  it('centers the upcoming match sheet and shows kickoff date instead of scheduled status', async () => {
    render(<StandingsScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Rencontres' }));
    fireEvent.press(screen.getByTestId('fixture-fixture-21-next'));

    expect(screen.getByText('Fiche rencontre')).toBeTruthy();
    const backdropStyle = StyleSheet.flatten(screen.getByTestId('match-details-backdrop').props.style);
    const modalStyle = StyleSheet.flatten(screen.getByTestId('match-details-card').props.style);
    const kickoffPillText = screen.getByTestId('match-details-kickoff-pill');

    expect(backdropStyle).toEqual(
      expect.objectContaining({
        alignItems: 'center',
        height: 390,
        justifyContent: 'center',
        width: 844,
      }),
    );
    expect(backdropStyle.paddingHorizontal).toBeUndefined();
    expect(modalStyle).toEqual(
      expect.objectContaining({
        alignSelf: 'center',
        width: expect.any(Number),
      }),
    );
    expect(modalStyle.width).toBeLessThanOrEqual(720);
    expect(modalStyle.width).toBeGreaterThan(680);
    expect(kickoffPillText.props.children).toEqual(expect.stringMatching(/26 mai.*20h/));
    expect(kickoffPillText.props.children).not.toBe('Programmé');
  });

  it("shows Coupe d'Algerie content for national divisions through cup tabs", async () => {
    render(<StandingsScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Rencontres' }));
    fireEvent.press(screen.getByRole('button', { name: "Coupe d'Algérie" }));

    expect(screen.getByTestId('cup-tabs')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Rencontres' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Schéma coupe' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Stats' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Meilleurs buteurs' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Meilleurs passeurs' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cartons jaunes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cartons rouges' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Notes' })).toBeTruthy();
    expect(screen.getByTestId('current-team-fixture-algeria-cup-fixture-1')).toBeTruthy();
    expect(screen.getByTestId('fixture-algeria-cup-fixture-neutral')).toBeTruthy();
    expect(screen.getAllByText("Coupe d'Algérie").length).toBeGreaterThan(0);
    expect(screen.getAllByText('Tour 1').length).toBeGreaterThan(0);
    expect(screen.queryByText('Si tu passes')).toBeNull();
    expect(screen.queryByTestId('standings-zero-stats')).toBeNull();
    expect(screen.queryByTestId('fixture-fixture-21-next')).toBeNull();

    const myCupCardStyle = StyleSheet.flatten(screen.getByTestId('current-team-fixture-algeria-cup-fixture-1').props.style);
    expect(myCupCardStyle).toEqual(
      expect.objectContaining({
        backgroundColor: expect.stringContaining('168,85,247'),
      }),
    );
    const neutralCupCardStyle = StyleSheet.flatten(screen.getByTestId('fixture-algeria-cup-fixture-neutral').props.style);
    expect(neutralCupCardStyle?.backgroundColor).not.toContain('168,85,247');

    fireEvent.press(screen.getByRole('button', { name: 'Schéma coupe' }));
    expect(screen.getByTestId('cup-bracket-scroll')).toBeTruthy();
    expect(screen.getByText('Si tu passes')).toBeTruthy();
    expect(screen.queryByTestId('current-team-fixture-algeria-cup-fixture-1')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Meilleurs buteurs' }));
    expect(screen.getAllByText('Meilleurs buteurs').length).toBeGreaterThan(0);
    expect(screen.getByText('JOUEUR')).toBeTruthy();
    expect(screen.getByText('CLUB')).toBeTruthy();
    expect(screen.getByText('BUTS')).toBeTruthy();
    expect(screen.getByTestId('standings-zero-stats')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Cartons rouges' }));
    expect(screen.getByText('CR')).toBeTruthy();
  });

  it('shows accepted friendly matches in their own calendar tab', async () => {
    render(<StandingsScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Amicaux' }));

    expect(screen.queryByTestId('cup-tabs')).toBeNull();
    expect(screen.getByTestId('matches-calendar-scroll')).toBeTruthy();
    expect(screen.getByTestId('current-team-fixture-friendly-fixture-1')).toBeTruthy();
    expect(screen.getAllByText(/Match amical/).length).toBeGreaterThan(0);
    expect(screen.getByText('Alger United')).toBeTruthy();
    expect(screen.getByText('Ami FC')).toBeTruthy();
    expect(screen.getByText(/10 mai.*21h30/)).toBeTruthy();

    const friendlyCardStyle = StyleSheet.flatten(screen.getByTestId('current-team-fixture-friendly-fixture-1').props.style);
    expect(friendlyCardStyle).toEqual(
      expect.objectContaining({
        backgroundColor: expect.stringContaining('34,197,94'),
      }),
    );
  });

  it('shows the local cup for lower divisions instead of Coupe Algerie', async () => {
    jest.mocked(getMySeason).mockResolvedValueOnce({
      currentMatchday: 8,
      division: {
        clubCount: 14,
        code: 'regional-season-2026',
        id: 'regional-division-1',
        level: 'REGIONAL',
        name: 'Ligue Regionale Centre',
        regionName: 'Centre',
        sector: null,
        wilayaName: null,
      },
      nextMatch: null,
      recentForm: [],
      scheduledMatches: [{
        awayClubId: 'club-12',
        awayClubName: 'Club 12',
        awayManagerName: 'Manager 12',
        awayScore: null,
        awayStarters: [],
        awayTeamOverall: 60,
        competitionType: 'REGIONAL_CUP',
        cupRound: 1,
        cupRoundName: 'Tour 1',
        homeClubId: 'club-4',
        homeClubName: 'Alger United',
        homeManagerName: 'Yanis Manager',
        homeScore: null,
        homeStarters: [],
        homeTeamOverall: 71,
        id: 'regional-cup-fixture-1',
        isCurrentUserMatch: true,
        matchday: 6,
        playedAt: null,
        scheduledAt: '2026-05-11T13:00:00.000Z',
        stats: null,
        status: 'SCHEDULED',
        substitutions: [],
        summaryEvents: [],
      }],
      season: {
        code: 'season-2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings,
    });
    render(<StandingsScreen />, { wrapper: TestProviders });

    expect(await screen.findByRole('button', { name: 'Coupe Régionale' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: "Coupe d'Algérie" })).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Coupe Régionale' }));

    expect(screen.getByTestId('current-team-fixture-regional-cup-fixture-1')).toBeTruthy();
    expect(screen.getAllByText('Coupe Régionale').length).toBeGreaterThan(0);
  });
});
