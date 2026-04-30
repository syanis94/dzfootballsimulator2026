import { ImageBackground, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/shared/components/app-text';
import { GAME_TAB_BAR_RESERVED_SPACE } from '@/shared/navigation/tab-bar-metrics';

const stadiumBackground = require('../../../assets/background.png');

type GamePlaceholderScreenProps = {
  description: string;
  eyebrow: string;
  title: string;
};

export function GamePlaceholderScreen({ description, eyebrow, title }: GamePlaceholderScreenProps) {
  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView
        testID="game-placeholder-content"
        style={[styles.screen, { paddingBottom: GAME_TAB_BAR_RESERVED_SPACE }]}>
        <View style={styles.panel}>
          <AppText style={styles.eyebrow}>{eyebrow}</AppText>
          <AppText style={styles.title}>{title}</AppText>
          <AppText style={styles.description}>{description}</AppText>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,10,20,0.48)',
  },
  background: {
    flex: 1,
  },
  description: {
    color: '#DCE8F6',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
    textAlign: 'center',
  },
  eyebrow: {
    color: '#8DEB2F',
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 17,
    textTransform: 'uppercase',
  },
  panel: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(4,21,36,0.86)',
    borderColor: 'rgba(145,185,225,0.56)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    marginTop: 76,
    maxWidth: 520,
    paddingHorizontal: 24,
    paddingVertical: 20,
    width: '90%',
  },
  screen: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 36,
    textAlign: 'center',
  },
});
