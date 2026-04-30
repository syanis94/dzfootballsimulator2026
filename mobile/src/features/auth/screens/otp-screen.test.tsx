import { render, screen } from '@testing-library/react-native';

import { OtpScreen } from './otp-screen';

describe('OtpScreen', () => {
  it('renders OTP confirmation controls', () => {
    render(<OtpScreen />);

    expect(screen.getByText('Confirmation OTP')).toBeTruthy();
    expect(screen.getByLabelText('Code de confirmation')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Confirmer le code' })).toBeTruthy();
  });
});
