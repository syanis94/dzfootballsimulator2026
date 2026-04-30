import { PropsWithChildren } from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { useAppTheme } from '@/core/theme/use-app-theme';

type AppTextVariant = 'body' | 'title' | 'subtitle' | 'muted' | 'eyebrow';

type AppTextProps = PropsWithChildren<
  TextProps & {
    variant?: AppTextVariant;
  }
>;

export function AppText({ children, style, variant = 'body', ...props }: AppTextProps) {
  const { colors } = useAppTheme();

  return (
    <Text
      {...props}
      style={[
        styles.base,
        { color: variant === 'muted' ? colors.mutedForeground : colors.foreground },
        variantStyles[variant],
        style,
      ]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    fontSize: 16,
    lineHeight: 22,
  },
});

const variantStyles = StyleSheet.create({
  body: {},
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    lineHeight: 38,
  },
});
