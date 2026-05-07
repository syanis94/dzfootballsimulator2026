import type { ReactNode } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

export function ClubAssetImage({
  fallback,
  size,
  style,
  testID,
  url,
}: {
  fallback?: ReactNode;
  size: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  url?: string | null;
}) {
  return (
    <View style={[styles.frame, { height: size, width: size }, style]}>
      {url ? (
        <Image
          resizeMode="contain"
          source={{ uri: url }}
          style={styles.image}
          testID={testID}
        />
      ) : (
        fallback ?? null
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    height: '100%',
    width: '100%',
  },
});
