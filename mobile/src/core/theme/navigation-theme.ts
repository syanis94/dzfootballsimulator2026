import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';
import type { ColorSchemeName } from 'react-native';

import { getThemeColors } from '@/core/theme/theme';

export function getNavigationTheme(colorScheme: ColorSchemeName): Theme {
  const colors = getThemeColors(colorScheme);
  const baseTheme = colorScheme === 'dark' ? DarkTheme : DefaultTheme;

  return {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      background: colors.background,
      border: colors.border,
      card: colors.surface,
      notification: colors.accent,
      primary: colors.primary,
      text: colors.foreground,
    },
  };
}
