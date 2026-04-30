import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GAME_TAB_BAR_RESERVED_SPACE } from '@/shared/navigation/tab-bar-metrics';

import { GamePlaceholderScreen } from './game-placeholder-screen';

describe('GamePlaceholderScreen', () => {
  it('keeps placeholder content above the custom tab bar', () => {
    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { height: 420, width: 900, x: 0, y: 0 },
          insets: { bottom: 0, left: 0, right: 0, top: 0 },
        }}>
        <GamePlaceholderScreen description="Module en préparation." eyebrow="Test" title="Match" />
      </SafeAreaProvider>,
    );

    const screenRoot = screen.getByTestId('game-placeholder-content');
    expect(StyleSheet.flatten(screenRoot.props.style)?.paddingBottom).toBeGreaterThanOrEqual(
      GAME_TAB_BAR_RESERVED_SPACE,
    );
  });
});
