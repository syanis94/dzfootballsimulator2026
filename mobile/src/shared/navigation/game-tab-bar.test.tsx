import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { type PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GameTabBar } from './game-tab-bar';
import { GAME_TAB_BAR_HEIGHT } from './tab-bar-metrics';

function TestSafeAreaProvider({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { height: 420, width: 900, x: 0, y: 0 },
        insets: { bottom: 0, left: 0, right: 0, top: 0 },
      }}>
      {children}
    </SafeAreaProvider>
  );
}

function createProps(activeIndex = 0): BottomTabBarProps {
  const routes = [
    { key: 'index-key', name: 'index' },
    { key: 'match-key', name: 'match' },
    { key: 'squad-key', name: 'squad' },
    { key: 'squad-overview-key', name: 'squad-overview' },
    { key: 'standings-key', name: 'standings' },
    { key: 'club-key', name: 'club' },
    { key: 'profile-key', name: 'profile' },
    { key: 'settings-key', name: 'settings' },
  ];

  const descriptors = Object.fromEntries(
    routes.map((route) => [
      route.key,
      {
        options: {
          title:
            route.name === 'index'
              ? 'Accueil'
              : route.name === 'squad'
                ? 'Effectif'
                : route.name === 'profile'
                ? 'Profil'
                : route.name === 'club'
                  ? 'Club'
                  : route.name === 'standings'
                    ? 'Classements'
                  : route.name === 'settings'
                    ? 'Réglages'
                    : 'Match',
        },
      },
    ]),
  ) as unknown as BottomTabBarProps['descriptors'];

  return {
    descriptors,
    insets: { bottom: 0, left: 0, right: 0, top: 0 },
    navigation: {
      emit: jest.fn(() => ({ defaultPrevented: false })),
      navigate: jest.fn(),
    } as unknown as BottomTabBarProps['navigation'],
    state: {
      history: [],
      index: activeIndex,
      key: 'tabs-key',
      routeNames: routes.map((route) => route.name),
      routes,
      stale: false,
      type: 'tab',
    } as unknown as BottomTabBarProps['state'],
  };
}

describe('GameTabBar', () => {
  beforeEach(() => {
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
  });

  it('renders the custom football navigation entries', () => {
    render(<GameTabBar {...createProps()} />, { wrapper: TestSafeAreaProvider });

    const shell = screen.getByTestId('game-tab-shell');
    expect(StyleSheet.flatten(shell.props.style)).toEqual(
      expect.objectContaining({
        backgroundColor: 'transparent',
        position: 'absolute',
      }),
    );
    expect(StyleSheet.flatten(shell.props.style)?.paddingBottom).toBe(10);
    const barStyle = StyleSheet.flatten(screen.getByTestId('game-tab-bar').props.style);
    expect(typeof barStyle?.height).toBe('number');
    expect(barStyle?.height).toBeLessThanOrEqual(GAME_TAB_BAR_HEIGHT);
    expect(barStyle?.height).toBeLessThanOrEqual(54);
    expect(screen.getByTestId('game-tab-bar')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Accueil' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Match' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Effectif' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Classements' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Club' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Profil' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Réglages' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'squad-overview' })).toBeNull();
  });

  it('navigates when a non-active tab is pressed', () => {
    const props = createProps();

    render(<GameTabBar {...props} />, { wrapper: TestSafeAreaProvider });

    fireEvent.press(screen.getByRole('button', { name: 'Effectif' }));

    expect(props.navigation.emit).toHaveBeenCalledWith({
      canPreventDefault: true,
      target: 'squad-key',
      type: 'tabPress',
    });
    expect(props.navigation.navigate).toHaveBeenCalledWith('squad', undefined);
  });
});
