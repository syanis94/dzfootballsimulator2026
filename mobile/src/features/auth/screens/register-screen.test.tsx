import { render, screen } from '@testing-library/react-native';

import { RegisterScreen } from './register-screen';

describe('RegisterScreen', () => {
  it('renders manager registration fields', () => {
    render(<RegisterScreen />);

    expect(screen.getByText('Créer ton club')).toBeTruthy();
    expect(screen.getByLabelText('Nom du manager')).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByLabelText('Mot de passe')).toBeTruthy();
    expect(screen.getByLabelText('Confirmation du mot de passe')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Envoyer le code OTP' })).toBeTruthy();
  });
});
