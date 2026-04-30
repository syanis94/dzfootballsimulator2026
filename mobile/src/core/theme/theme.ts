import type { ColorSchemeName } from 'react-native';

type ThemeColors = {
  background: string;
  surface: string;
  foreground: string;
  mutedForeground: string;
  border: string;
  primary: string;
  primaryForeground: string;
  accent: string;
  danger: string;
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 6,
  md: 8,
  lg: 12,
} as const;

export const lightColors: ThemeColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  foreground: '#111827',
  mutedForeground: '#64748B',
  border: '#E2E8F0',
  primary: '#2563EB',
  primaryForeground: '#FFFFFF',
  accent: '#16A34A',
  danger: '#DC2626',
} as const;

export const darkColors: ThemeColors = {
  background: '#0F172A',
  surface: '#182235',
  foreground: '#F8FAFC',
  mutedForeground: '#CBD5E1',
  border: '#334155',
  primary: '#60A5FA',
  primaryForeground: '#0F172A',
  accent: '#4ADE80',
  danger: '#F87171',
} as const;

export type AppColors = ThemeColors;

export function getThemeColors(colorScheme: ColorSchemeName): AppColors {
  return colorScheme === 'dark' ? darkColors : lightColors;
}
