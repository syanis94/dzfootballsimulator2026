import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import * as ReactNative from 'react-native';

import {
  getMatchPressConference,
  simulateNextMatch,
  submitMatchPressConference,
} from '@/features/matches/api/matches-api';
import { MatchDayScreen } from './match-day-screen';

jest.mock('@/features/matches/api/matches-api', () => ({
  getMatchPressConference: jest.fn(),
  simulateNextMatch: jest.fn(),
  submitMatchPressConference: jest.fn(),
}));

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
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('MatchDayScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.mocked(submitMatchPressConference).mockResolvedValue({
      article: {
        body: 'Article',
        clubId: 'club-1',
        createdAt: '2026-05-01T10:00:00.000Z',
        divisionId: 'division-1',
        id: 'article-1',
        managerName: 'Manager DZ',
        payload: null,
        source: 'El Heddaf',
        summary: 'Résumé',
        title: 'Titre',
        type: 'PRE_MATCH_INTERVIEW',
      },
    });
    jest.mocked(simulateNextMatch).mockResolvedValue({
      events: [],
      fixtureId: 'fixture-1',
      matchId: 'match-1',
      matchday: 5,
      playerRatings: [],
      score: { away: 1, home: 2 },
      stats: {
        away: { fouls: 10, injuries: 0, possession: 46, redCards: 0, shots: 8, shotsOnTarget: 3, xG: 0.8, yellowCards: 2 },
        home: { fouls: 8, injuries: 0, possession: 54, redCards: 0, shots: 13, shotsOnTarget: 6, xG: 1.9, yellowCards: 1 },
      },
    });
  });

  it('shows three pre-match questions and publishes manager answers', async () => {
    jest.mocked(getMatchPressConference).mockResolvedValue({
      conference: buildConference(false),
    });

    render(<MatchDayScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Conférence de presse')).toBeTruthy();
    expect(screen.getByTestId('match-day-background').props.source).toEqual(
      require('../../../../assets/backgroundnologo.png'),
    );
    const contentStyle = StyleSheet.flatten(screen.getByTestId('match-day-content').props.style);
    expect(contentStyle.paddingHorizontal).toBeLessThanOrEqual(18);
    expect(contentStyle.paddingBottom).toBeLessThanOrEqual(46);
    expect(contentStyle.maxWidth).toBeUndefined();
    expect(await screen.findByText('Avant-match')).toBeTruthy();
    const panel = await screen.findByTestId('match-conference-panel');
    const panelStyle = StyleSheet.flatten(panel.props.style);
    expect(panelStyle.flex).toBe(1);
    expect(screen.getByTestId('question-step-1')).toBeTruthy();
    expect(screen.getByTestId('question-step-2')).toBeTruthy();
    expect(screen.getByTestId('question-step-3')).toBeTruthy();
    expect(await screen.findAllByPlaceholderText('Réponse du manager...')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Publier la conférence' })).toBeNull();

    fireEvent.changeText(screen.getByLabelText('Réponse question 1'), 'On va imposer notre rythme.');
    fireEvent.press(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.changeText(screen.getByLabelText('Réponse question 2'), 'Ils sont dangereux en transition.');
    fireEvent.press(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.changeText(screen.getByLabelText('Réponse question 3'), 'Nos cadres doivent guider le groupe.');
    fireEvent.press(screen.getByRole('button', { name: 'Publier la conférence' }));

    await waitFor(() => {
      expect(submitMatchPressConference).toHaveBeenCalledWith({
        answers: [
          { answer: 'On va imposer notre rythme.', questionId: 'q1' },
          { answer: 'Ils sont dangereux en transition.', questionId: 'q2' },
          { answer: 'Nos cadres doivent guider le groupe.', questionId: 'q3' },
        ],
        fixtureId: 'fixture-1',
        stage: 'PRE_MATCH',
      });
    });
  });

  it('lets the manager simulate once the pre-match conference is submitted', async () => {
    jest.mocked(getMatchPressConference).mockResolvedValue({
      conference: buildConference(true),
    });

    render(<MatchDayScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Conférence publiée')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Jouer le match' }));

    expect(await screen.findByText('Résultat 2 - 1')).toBeTruthy();
    expect(simulateNextMatch).toHaveBeenCalled();
  });

  it('shows a closed pre-match conference after the cutoff and still lets the manager simulate', async () => {
    jest.mocked(getMatchPressConference).mockResolvedValue({
      conference: buildConference(false, { canSubmit: false }),
    });

    render(<MatchDayScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Conférence fermée')).toBeTruthy();
    expect(screen.queryByPlaceholderText('Réponse du manager...')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Jouer le match' }));

    expect(await screen.findByText('Résultat 2 - 1')).toBeTruthy();
    expect(simulateNextMatch).toHaveBeenCalled();
  });

  it('keeps the match interview answer input bounded inside its card', async () => {
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 844,
      scale: 1,
      width: 390,
    });
    jest.mocked(getMatchPressConference).mockResolvedValue({
      conference: buildConference(false, { stage: 'POST_MATCH' }),
    });

    render(<MatchDayScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Après-match')).toBeTruthy();
    const questionCardStyle = StyleSheet.flatten(screen.getByTestId('active-question-card').props.style);
    const answerInputStyle = StyleSheet.flatten(screen.getByLabelText('Réponse question 1').props.style);

    expect(questionCardStyle.overflow).toBe('hidden');
    expect(answerInputStyle.flex).toBeUndefined();
    expect(answerInputStyle.minHeight).toBeLessThanOrEqual(70);
    expect(answerInputStyle.maxHeight).toBeLessThanOrEqual(78);
  });

  it('keeps the post-match answer input visible beside the question in landscape', async () => {
    jest.mocked(getMatchPressConference).mockResolvedValue({
      conference: buildConference(false, { stage: 'POST_MATCH' }),
    });

    render(<MatchDayScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Après-match')).toBeTruthy();
    const questionCardStyle = StyleSheet.flatten(screen.getByTestId('active-question-card').props.style);
    const promptBlockStyle = StyleSheet.flatten(screen.getByTestId('active-question-prompt').props.style);
    const answerInputStyle = StyleSheet.flatten(screen.getByLabelText('Réponse question 1').props.style);

    expect(questionCardStyle.flexDirection).toBe('row');
    expect(promptBlockStyle.flexBasis).toBe('42%');
    expect(answerInputStyle.flex).toBe(1);
    expect(answerInputStyle.minHeight).toBeGreaterThanOrEqual(72);
  });

  it('keeps the landscape conference actions above the tab menu', async () => {
    jest.mocked(getMatchPressConference).mockResolvedValue({
      conference: buildConference(false, { stage: 'POST_MATCH' }),
    });

    render(<MatchDayScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Après-match')).toBeTruthy();
    const contentStyle = StyleSheet.flatten(screen.getByTestId('match-day-content').props.style);
    const panelStyle = StyleSheet.flatten(screen.getByTestId('match-conference-panel').props.style);

    expect(contentStyle.paddingBottom).toBeGreaterThanOrEqual(32);
    expect(contentStyle.paddingBottom).toBeLessThanOrEqual(42);
    expect(panelStyle.flex).toBe(1);
  });

  it('lets the manager ignore questions and publishes from the final question only', async () => {
    jest.mocked(getMatchPressConference).mockResolvedValue({
      conference: buildConference(false, { stage: 'POST_MATCH' }),
    });

    render(<MatchDayScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Après-match')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Publier la conférence' })).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Ignorer la question' }));
    expect(await screen.findByText('Question 2/3')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Ignorer la question' }));
    expect(await screen.findByText('Question 3/3')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Publier la conférence' }));

    await waitFor(() => {
      expect(submitMatchPressConference).toHaveBeenCalledWith({
        answers: [
          { answer: 'Question ignorée.', questionId: 'q1' },
          { answer: 'Question ignorée.', questionId: 'q2' },
          { answer: 'Question ignorée.', questionId: 'q3' },
        ],
        fixtureId: 'fixture-1',
        stage: 'POST_MATCH',
      });
    });
  });
});

function buildConference(
  submitted: boolean,
  overrides: { canSubmit?: boolean; stage?: 'PRE_MATCH' | 'POST_MATCH' } = {},
) {
  const stage = overrides.stage ?? 'PRE_MATCH';

  return {
    canSubmit: overrides.canSubmit ?? !submitted,
    closesAt: '2026-05-10T18:50:00.000Z',
    fixture: {
      awayClubName: 'USM Akbou',
      awayScore: stage === 'POST_MATCH' ? 1 : null,
      divisionName: 'Ligue Wilaya Béjaïa',
      homeClubName: 'JS Akbou',
      homeScore: stage === 'POST_MATCH' ? 2 : null,
      id: 'fixture-1',
      managerClubName: 'JS Akbou',
      managerIsHome: true,
      matchday: 5,
      opponentClubName: 'USM Akbou',
      playedAt: stage === 'POST_MATCH' ? '2026-05-10T20:45:00.000Z' : null,
      scheduledAt: '2026-05-10T19:00:00.000Z',
      status: stage === 'POST_MATCH' ? 'PLAYED' as const : 'SCHEDULED' as const,
    },
    importance: {
      label: 'match important',
      level: 'NORMAL' as const,
      reasons: ['duel direct'],
    },
    questions: [
      { id: 'q1', prompt: 'Votre plan ?', stage, topic: 'OWN_TEAM' as const },
      { id: 'q2', prompt: 'L’adversaire ?', stage, topic: 'OPPONENT' as const },
      { id: 'q3', prompt: 'Un joueur clé ?', stage, topic: 'OWN_PLAYER' as const },
    ],
    stage,
    submitted,
  };
}
