import { router } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getCurrentUser } from '@/features/auth/api/auth-api';
import { getMyClub } from '@/features/clubs/api/clubs-api';
import { AppText } from '@/shared/components/app-text';

const loadingBackground = require('../../../../assets/backgroundloading.png');
const CLUB_GATE_TIMEOUT_MS = 12_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      reject(new ApiError('La vérification prend trop de temps. Réessaie.', 408));
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  });
}

export function ClubGateScreen() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const isMountedRef = useRef(true);
  const isCheckingRef = useRef(false);

  const checkClub = useCallback(async () => {
    if (isCheckingRef.current) {
      return;
    }

    setErrorMessage(null);
    setIsChecking(true);
    isCheckingRef.current = true;

    try {
      await withTimeout(getCurrentUser(), CLUB_GATE_TIMEOUT_MS);
      const { club } = await withTimeout(getMyClub(), CLUB_GATE_TIMEOUT_MS);
      if (!isMountedRef.current) {
        return;
      }
      router.replace(club ? (club.needsInterview ? '/club/interview' : '/(tabs)') : '/club/create');
    } catch (error) {
      if (isMissingSession(error)) {
        await authTokenStorage.remove();
        await authTokenStorage.removeGuest();
        router.replace('/login');
        return;
      }
      setErrorMessage(error instanceof ApiError ? error.message : 'Impossible de vérifier ton club.');
    } finally {
      if (isMountedRef.current) {
        setIsChecking(false);
        isCheckingRef.current = false;
      }
    }
  }, []);

  useEffect(() => {
    checkClub();
    return () => {
      isMountedRef.current = false;
    };
  }, [checkClub]);

  return (
    <ImageBackground
      testID="club-gate-background"
      resizeMode="cover"
      source={loadingBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView style={styles.screen}>
        <View style={styles.panel}>
          <View style={styles.badge}>
            <ShieldCheck color="#8DFF1A" size={42} strokeWidth={2.4} />
          </View>
          <View style={styles.copy}>
            <AppText style={styles.kicker}>Accès manager</AppText>
            <AppText style={styles.title}>Vérification du club</AppText>
            <AppText style={styles.subtitle}>Recherche de votre session et de votre club.</AppText>
          </View>
          {isChecking && <ActivityIndicator color="#8DFF1A" />}
          <View testID="club-gate-progress" style={styles.progressTrack}>
            {isChecking && <View style={styles.progressFill} />}
          </View>
          {errorMessage && (
            <>
              <AppText style={styles.errorText}>{errorMessage}</AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Réessayer"
                disabled={isChecking}
                onPress={checkClub}
                style={({ pressed }) => [
                  styles.retryButton,
                  pressed && styles.pressed,
                  isChecking && styles.retryButtonDisabled,
                ]}>
                <AppText style={styles.retryText}>
                  {isChecking ? 'Réessayer...' : 'Réessayer'}
                </AppText>
              </Pressable>
            </>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function isMissingSession(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.status === 404);
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,6,16,0.2)',
  },
  background: {
    backgroundColor: '#020914',
    flex: 1,
  },
  badge: {
    alignItems: 'center',
  },
  copy: {
    alignItems: 'center',
    gap: 7,
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17,
    textAlign: 'center',
  },
  kicker: {
    color: '#8DFF1A',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  panel: {
    alignItems: 'center',
    backgroundColor: 'rgba(6,18,30,0.82)',
    borderColor: 'rgba(141,255,26,0.32)',
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 12,
    maxWidth: 420,
    padding: 20,
    width: '88%',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },
  retryButton: {
    alignItems: 'center',
    backgroundColor: '#64C934',
    borderColor: '#99E36B',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 46,
    paddingHorizontal: 20,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  retryButtonDisabled: {
    backgroundColor: '#4a8f2d',
    borderColor: '#78b85f',
    opacity: 0.7,
  },
  progressFill: {
    backgroundColor: '#8DFF1A',
    borderRadius: 999,
    height: '100%',
    shadowColor: '#8DFF1A',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 10,
    width: '62%',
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
    padding: 24,
  },
  subtitle: {
    color: '#D6F6DE',
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 34,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
});
