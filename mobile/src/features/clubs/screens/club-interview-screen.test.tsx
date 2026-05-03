import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { submitElHeddafInterview } from '@/features/news/api/news-api';
import { ClubInterviewScreen } from './club-interview-screen';

jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
  },
}));

jest.mock('@/features/news/api/news-api', () => ({
  submitElHeddafInterview: jest.fn(),
}));

describe('ClubInterviewScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(submitElHeddafInterview).mockResolvedValue({
      article: {
        body: 'Article complet',
        clubId: 'club-1',
        createdAt: '2026-05-01T09:30:00.000Z',
        divisionId: 'division-1',
        id: 'article-1',
        managerName: 'Manager DZ',
        payload: null,
        source: 'El Heddaf',
        summary: 'Résumé',
        title: 'Titre',
        type: 'INTERVIEW_MANAGER',
      },
    });
  });

  it('publishes open interview answers before entering the home screen', async () => {
    render(<ClubInterviewScreen />);

    expect(screen.getByText('Interview El Heddaf')).toBeTruthy();
    expect(screen.getByText('Conférence de présentation')).toBeTruthy();
    expect(screen.getByText('Question 1 sur 5')).toBeTruthy();
    expect(screen.queryByLabelText('Ambition sportive')).toBeNull();

    fireEvent.changeText(
      screen.getByLabelText('Identité du club'),
      'Un club populaire, discipliné et proche de sa ville.',
    );
    fireEvent.press(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.changeText(
      await screen.findByLabelText('Ambition sportive'),
      'Nous voulons jouer les premiers rôles dès cette saison.',
    );
    fireEvent.press(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.changeText(
      await screen.findByLabelText('Style de jeu'),
      'Une équipe agressive, rapide et capable de garder le ballon.',
    );
    fireEvent.press(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.changeText(
      await screen.findByLabelText('Message aux supporters'),
      'Ils seront notre force dans les moments difficiles.',
    );
    fireEvent.press(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.changeText(
      await screen.findByLabelText('Promesse du manager'),
      'On respectera le maillot à chaque match.',
    );
    fireEvent.press(screen.getByRole('button', { name: "Publier l'article" }));

    await waitFor(() => {
      expect(submitElHeddafInterview).toHaveBeenCalledWith({
        ambition: 'Nous voulons jouer les premiers rôles dès cette saison.',
        identity: 'Un club populaire, discipliné et proche de sa ville.',
        playStyle: 'Une équipe agressive, rapide et capable de garder le ballon.',
        promise: 'On respectera le maillot à chaque match.',
        supporters: 'Ils seront notre force dans les moments difficiles.',
      });
      expect(router.replace).toHaveBeenCalledWith('/(tabs)');
    });
  });

  it('keeps the active question and answer input in the same keyboard-aware stage', () => {
    render(<ClubInterviewScreen />);

    expect(screen.getByTestId('club-interview-keyboard-layout')).toBeTruthy();
    expect(screen.getByTestId('club-interview-stage')).toBeTruthy();
    expect(screen.getByTestId('club-interview-question-card')).toBeTruthy();
    expect(screen.getByTestId('club-interview-answer-card')).toBeTruthy();
    expect(screen.getByTestId('club-interview-answer-input')).toBeTruthy();
  });

  it('lets the manager skip an interview question before publishing', async () => {
    render(<ClubInterviewScreen />);

    fireEvent.changeText(screen.getByLabelText('Identité du club'), 'Un club sérieux et ambitieux.');
    fireEvent.press(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Ignorer la question' }));
    fireEvent.changeText(await screen.findByLabelText('Style de jeu'), 'Un bloc haut et des transitions rapides.');
    fireEvent.press(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.changeText(await screen.findByLabelText('Message aux supporters'), 'Restez derrière nous toute la saison.');
    fireEvent.press(screen.getByRole('button', { name: 'Suivant' }));
    fireEvent.changeText(await screen.findByLabelText('Promesse du manager'), 'On donnera tout à chaque sortie.');
    fireEvent.press(screen.getByRole('button', { name: "Publier l'article" }));

    await waitFor(() => {
      expect(submitElHeddafInterview).toHaveBeenCalledWith({
        ambition: 'Le manager préfère garder cette réponse pour le vestiaire.',
        identity: 'Un club sérieux et ambitieux.',
        playStyle: 'Un bloc haut et des transitions rapides.',
        promise: 'On donnera tout à chaque sortie.',
        supporters: 'Restez derrière nous toute la saison.',
      });
    });
  });
});
