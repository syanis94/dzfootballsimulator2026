import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';

import { registerManager } from '@/features/auth/api/auth-api';

import { RegisterScreen } from './register-screen';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    push: jest.fn(),
    replace: jest.fn(),
  },
}));

jest.mock('@/features/auth/api/auth-api', () => ({
  registerManager: jest.fn(),
}));

describe('RegisterScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(registerManager).mockResolvedValue({
      challengeId: 'challenge-1',
      email: 'manager@club.dz',
      expiresAt: '2026-04-30T12:00:00.000Z',
      purpose: 'REGISTER',
    });
  });

  it('renders manager registration fields', () => {
    render(<RegisterScreen />);

    expect(screen.getByTestId('register-background')).toBeTruthy();
    expect(screen.getByText('Créer votre compte')).toBeTruthy();
    expect(screen.getByLabelText("Nom d'utilisateur")).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByLabelText('Mot de passe')).toBeTruthy();
    expect(screen.getByLabelText('Confirmer le mot de passe')).toBeTruthy();
    expect(screen.queryByLabelText('Wilaya')).toBeNull();
    expect(screen.getByRole('button', { name: 'Créer mon club' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Déjà un compte ? Connexion' })).toBeTruthy();
  });

  it('uses a fixed single-screen layout without scroll', () => {
    const view = render(<RegisterScreen />);

    expect(view.UNSAFE_queryByType(ScrollView)).toBeNull();
    expect(screen.getByTestId('register-fixed-layout')).toBeTruthy();
  });

  it('starts registration without sending a wilaya', async () => {
    render(<RegisterScreen />);

    fireEvent.changeText(screen.getByLabelText("Nom d'utilisateur"), 'Manager DZ');
    fireEvent.changeText(screen.getByLabelText('Email'), 'manager@club.dz');
    fireEvent.changeText(screen.getByLabelText('Mot de passe'), 'terrain2026');
    fireEvent.changeText(screen.getByLabelText('Confirmer le mot de passe'), 'terrain2026');
    fireEvent.press(screen.getByRole('button', { name: 'Créer mon club' }));

    await waitFor(() => {
      expect(registerManager).toHaveBeenCalledWith({
        email: 'manager@club.dz',
        managerName: 'Manager DZ',
        password: 'terrain2026',
      });
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/otp',
        params: {
          challengeId: 'challenge-1',
          email: 'manager@club.dz',
          purpose: 'REGISTER',
        },
      });
    });
  });
});
