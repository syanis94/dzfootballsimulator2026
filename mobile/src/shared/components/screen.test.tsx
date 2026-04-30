import { render, screen } from '@testing-library/react-native';
import { Text, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GAME_TAB_BAR_RESERVED_SPACE } from '@/shared/navigation/tab-bar-metrics';

import { Screen } from './screen';

describe('Screen', () => {
  it('reserves bottom space for the custom tab bar', () => {
    render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { height: 420, width: 900, x: 0, y: 0 },
          insets: { bottom: 0, left: 0, right: 0, top: 0 },
        }}>
        <Screen>
          <Text>Contenu</Text>
        </Screen>
      </SafeAreaProvider>,
    );

    const scrollContent = screen.getByTestId('shared-screen-scroll');
    expect(StyleSheet.flatten(scrollContent.props.contentContainerStyle)?.paddingBottom).toBeGreaterThanOrEqual(
      GAME_TAB_BAR_RESERVED_SPACE,
    );
  });
});
