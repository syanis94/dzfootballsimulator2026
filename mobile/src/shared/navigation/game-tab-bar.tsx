import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { ChartNoAxesCombined, CirclePlay, Home, Shield, User, Users } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { useGameScale } from '@/shared/layout/game-scale';
import { GAME_TAB_BAR_HEIGHT } from '@/shared/navigation/tab-bar-metrics';

type TabIcon = typeof Home;

const tabIcons: Record<string, TabIcon> = {
  club: Shield,
  index: Home,
  match: CirclePlay,
  profile: User,
  squad: Users,
  standings: ChartNoAxesCombined,
};

export function GameTabBar({ descriptors, navigation, state }: BottomTabBarProps) {
  const scale = useGameScale();
  const visibleRoutes = state.routes.filter((route) => {
    const options = descriptors[route.key]?.options as { href?: unknown } | undefined;
    return (
      route.name !== 'settings' &&
      route.name !== 'squad-overview' &&
      route.name !== 'tactics' &&
      options?.href !== null
    );
  });
  const currentRouteName = state.routes[state.index]?.name;

  return (
    <View
      testID="game-tab-shell"
      style={[
        styles.outer,
        {
          bottom: scale.s(-6),
          paddingBottom: 10,
          paddingHorizontal: scale.sx(28),
          paddingTop: scale.s(1),
        },
      ]}>
      <View
        testID="game-tab-bar"
        style={[
          styles.bar,
          {
            borderRadius: scale.s(7),
            height: scale.s(GAME_TAB_BAR_HEIGHT),
          },
        ]}>
        {visibleRoutes.map((route) => {
          const descriptor = descriptors[route.key];
          const routeIndex = state.routes.findIndex((item) => item.key === route.key);
          const isFocused =
            state.index === routeIndex ||
            (route.name === 'squad' &&
              (currentRouteName === 'squad-overview' || currentRouteName === 'tactics'));
          const label =
            typeof descriptor.options.tabBarLabel === 'string'
              ? descriptor.options.tabBarLabel
              : descriptor.options.title ?? route.name;
          const Icon = tabIcons[route.name] ?? CirclePlay;

          const onPress = () => {
            const event = navigation.emit({
              canPreventDefault: true,
              target: route.key,
              type: 'tabPress',
            });

            if (!isFocused && !event.defaultPrevented) {
              (navigation.navigate as (name: string, params?: object) => void)(
                route.name,
                route.params,
              );
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={isFocused ? { selected: true } : {}}
              onPress={onPress}
              style={({ pressed }) => [
                styles.item,
                isFocused && styles.itemActive,
                pressed && styles.itemPressed,
              ]}>
              {isFocused && <View style={styles.activeGlow} />}
              <Icon color={isFocused ? '#8DFF1A' : '#EAF3FF'} size={scale.s(14)} strokeWidth={2.5} />
              <AppText
                style={[
                  styles.label,
                  {
                    fontSize: scale.fs(7),
                    lineHeight: scale.fs(9),
                  },
                  isFocused && styles.labelActive,
                ]}>
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  activeGlow: {
    backgroundColor: 'rgba(141,255,26,0.24)',
    borderRadius: 999,
    bottom: 2,
    height: 2,
    left: 30,
    position: 'absolute',
    right: 30,
    shadowColor: '#8DFF1A',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  bar: {
    backgroundColor: 'rgba(4,21,36,0.92)',
    borderColor: 'rgba(120,210,255,0.32)',
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
    shadowColor: '#081B2C',
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.46,
    shadowRadius: 18,
  },
  item: {
    alignItems: 'center',
    borderLeftColor: 'rgba(145,185,225,0.16)',
    borderLeftWidth: 1,
    flex: 1,
    gap: 1,
    justifyContent: 'center',
  },
  itemActive: {
    backgroundColor: 'rgba(141,255,26,0.08)',
  },
  itemPressed: {
    opacity: 0.76,
  },
  label: {
    color: '#DCE8F6',
    fontWeight: '800',
    textAlign: 'center',
  },
  labelActive: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  outer: {
    backgroundColor: 'transparent',
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
  },
});
