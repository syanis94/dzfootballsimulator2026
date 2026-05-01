import { ImageBackground, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/shared/components/app-text';

const loadingBackground = require('../../../assets/backgroundloading.png');

type GameLoadingScreenProps = {
  label?: string;
  progress?: number;
};

export function GameLoadingScreen({ label = 'Chargement...', progress }: GameLoadingScreenProps) {
  const clampedProgress =
    typeof progress === 'number' ? Math.max(8, Math.min(100, progress)) : null;

  return (
    <ImageBackground
      testID="game-loading-background"
      resizeMode="cover"
      source={loadingBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView style={styles.screen}>
        <View style={styles.loadingBlock}>
          <AppText style={styles.loadingText}>{label}</AppText>
          <View testID="game-loading-progress" style={styles.progressTrack}>
            {clampedProgress !== null && (
              <View style={[styles.progressFill, { width: `${clampedProgress}%` }]} />
            )}
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,6,16,0.18)',
  },
  background: {
    backgroundColor: '#020914',
    flex: 1,
  },
  loadingBlock: {
    alignItems: 'center',
    gap: 10,
    marginTop: 92,
  },
  loadingText: {
    color: '#F7FAFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 27,
    textShadowColor: 'rgba(0,0,0,0.48)',
    textShadowOffset: { height: 2, width: 0 },
    textShadowRadius: 5,
    textTransform: 'uppercase',
  },
  progressFill: {
    backgroundColor: '#8DFF1A',
    borderRadius: 999,
    height: '100%',
    shadowColor: '#8DFF1A',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 10,
  },
  progressTrack: {
    backgroundColor: 'rgba(7,21,35,0.78)',
    borderColor: 'rgba(141,255,26,0.42)',
    borderRadius: 999,
    borderWidth: 1,
    height: 9,
    overflow: 'hidden',
    width: 210,
  },
  screen: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
});
