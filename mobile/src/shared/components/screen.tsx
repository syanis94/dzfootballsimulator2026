import { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/core/theme/use-app-theme';
import { useViewportLayout } from '@/shared/layout/orientation-layout';
import { GAME_TAB_BAR_RESERVED_SPACE } from '@/shared/navigation/tab-bar-metrics';

type ScreenProps = PropsWithChildren<{
  contentStyle?: ViewStyle;
}>;

export function Screen({ children, contentStyle }: ScreenProps) {
  const { colors, spacing } = useAppTheme();
  const layout = useViewportLayout();
  const screenBackground =
    typeof contentStyle?.backgroundColor === 'string' ? contentStyle.backgroundColor : colors.background;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: screenBackground }]}>
      <ScrollView
        testID="shared-screen-scroll"
        contentContainerStyle={[
          styles.content,
          {
            gap: spacing.lg,
            maxWidth: layout.maxContentWidth,
            paddingHorizontal: layout.horizontalPadding,
            paddingVertical: layout.verticalPadding,
          },
          contentStyle,
          {
            paddingBottom: layout.verticalPadding + GAME_TAB_BAR_RESERVED_SPACE,
          },
        ]}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    alignSelf: 'center',
    flexGrow: 1,
    width: '100%',
  },
  safeArea: {
    flex: 1,
  },
});
