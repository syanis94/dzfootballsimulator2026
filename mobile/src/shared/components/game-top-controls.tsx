import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { GameScale } from '@/shared/layout/game-scale';

type GameTopButtonProps = {
  icon: LucideIcon;
  iconSize?: number;
  label: string;
  onPress?: () => void;
  scale: GameScale;
  size?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  tone?: string;
  withDot?: boolean;
};

type GameTopControlsProps = {
  left?: ReactNode;
  right?: ReactNode;
  scale: GameScale;
  style?: StyleProp<ViewStyle>;
};

export function GameTopControls({ left, right, scale, style }: GameTopControlsProps) {
  return (
    <View style={[styles.controls, style]}>
      <View style={styles.leftGroup}>{left}</View>
      <View style={[styles.rightGroup, { gap: scale.s(5) }]}>{right}</View>
    </View>
  );
}

export function GameTopButton({
  icon: Icon,
  iconSize = 16,
  label,
  onPress,
  scale,
  size = 30,
  style,
  testID,
  tone = '#EAF3FF',
  withDot = false,
}: GameTopButtonProps) {
  const resolvedSize = scale.s(size);

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        {
          borderRadius: Math.round(resolvedSize / 2),
          height: resolvedSize,
          opacity: pressed ? 0.72 : 1,
          width: resolvedSize,
        },
        style,
      ]}>
      <Icon color={tone} size={scale.s(iconSize)} strokeWidth={2.5} />
      {withDot ? (
        <View
          testID="game-top-button-dot"
          style={[
            styles.notificationDot,
            {
              height: scale.s(7),
              right: scale.s(1),
              top: scale.s(1),
              width: scale.s(7),
            },
          ]}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.72)',
    borderColor: 'rgba(220,235,255,0.5)',
    borderWidth: 1,
    justifyContent: 'center',
  },
  controls: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'absolute',
    zIndex: 3,
  },
  leftGroup: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  notificationDot: {
    backgroundColor: '#99E600',
    borderColor: '#DDFBCB',
    borderRadius: 999,
    borderWidth: 1,
    position: 'absolute',
  },
  rightGroup: {
    alignItems: 'center',
    flexDirection: 'row',
  },
});
