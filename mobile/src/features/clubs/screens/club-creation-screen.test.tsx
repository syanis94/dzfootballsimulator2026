import { render, screen } from '@testing-library/react-native';

import { ClubCreationScreen } from './club-creation-screen';

jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
  },
}));

describe('ClubCreationScreen', () => {
  it('starts the multi-step club creation with identity fields and logout', () => {
    render(<ClubCreationScreen />);

    expect(screen.getByText('Création du club')).toBeTruthy();
    expect(screen.getByText('Étape 1 sur 5')).toBeTruthy();
    expect(screen.getByLabelText('Nom du club')).toBeTruthy();
    expect(screen.getByLabelText('Nom du stade')).toBeTruthy();
    expect(screen.getByLabelText('Nom des ultras')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeTruthy();
  });
});
