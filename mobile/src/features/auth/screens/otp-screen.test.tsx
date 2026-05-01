import { render, screen } from '@testing-library/react-native';

import { OtpScreen } from './otp-screen';

describe('OtpScreen', () => {
  it('renders OTP confirmation controls', () => {
    render(<OtpScreen />);

    expect(screen.getByTestId('otp-background')).toBeTruthy();
    expect(screen.getByText('Vérification OTP')).toBeTruthy();
    expect(screen.getByText('Entrez le code reçu par email')).toBeTruthy();
    expect(screen.getByLabelText('Code OTP')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Vérifier le code' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Renvoyer le code' })).toBeTruthy();
  });
});
