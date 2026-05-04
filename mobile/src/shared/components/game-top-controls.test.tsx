import { fireEvent, render, screen } from '@testing-library/react-native';
import { Bell, LogOut, Menu } from 'lucide-react-native';

import { createGameScale } from '@/shared/layout/game-scale';

import { GameTopButton, GameTopControls } from './game-top-controls';

const scale = createGameScale(844, 390);

describe('GameTopControls', () => {
  it('renders reusable round icon buttons with notification dots and press handlers', () => {
    const onMenuPress = jest.fn();
    const onLogoutPress = jest.fn();

    render(
      <GameTopControls
        left={<GameTopButton icon={Menu} label="Menu principal" onPress={onMenuPress} scale={scale} />}
        right={[
          <GameTopButton icon={Bell} key="notifications" label="Notifications" scale={scale} withDot />,
          <GameTopButton icon={LogOut} key="logout" label="Déconnexion" onPress={onLogoutPress} scale={scale} tone="#FFB4B4" />,
        ]}
        scale={scale}
      />,
    );

    fireEvent.press(screen.getByRole('button', { name: 'Menu principal' }));
    fireEvent.press(screen.getByRole('button', { name: 'Déconnexion' }));

    expect(onMenuPress).toHaveBeenCalledTimes(1);
    expect(onLogoutPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('game-top-button-dot')).toBeTruthy();
  });
});
