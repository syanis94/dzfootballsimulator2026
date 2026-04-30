import { useColorScheme } from 'react-native';

import { getThemeColors, radii, spacing } from '@/core/theme/theme';

export function useAppTheme() {
  const colorScheme = useColorScheme();

  return {
    colorScheme,
    colors: getThemeColors(colorScheme),
    radii,
    spacing,
  };
}
