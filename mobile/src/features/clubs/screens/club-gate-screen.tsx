import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getCurrentUser } from '@/features/auth/api/auth-api';
import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMySeason } from '@/features/competitions/api/competitions-api';
import { getMyClubFacilities } from '@/features/facilities/api/facilities-api';
import { getMyDivisionNews } from '@/features/news/api/news-api';
import { getMyTactic } from '@/features/tactics/api/tactics-api';
import { AppText } from '@/shared/components/app-text';

const loadingBackground = require('../../../../assets/backgroundloading.png');
const CLUB_GATE_TIMEOUT_MS = 15_000;

type LoadingStep = {
  label: string;
  weight: number;
};

const LOADING_STEPS: LoadingStep[] = [
  { label: 'Vérification session...', weight: 10 },
  { label: 'Chargement du club...', weight: 15 },
  { label: 'Chargement de la saison...', weight: 25 },
  { label: 'Chargement tactique...', weight: 15 },
  { label: 'Chargement installations...', weight: 15 },
  { label: 'Chargement actualités...', weight: 15 },
  { label: 'Préparation du bureau...', weight: 5 },
];

const TOTAL_WEIGHT = LOADING_STEPS.reduce((sum, step) => sum + step.weight, 0);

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
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const animatedProgress = useRef(new Animated.Value(0)).current;
  const isMountedRef = useRef(true);
  const isCheckingRef = useRef(false);

  const advanceProgress = useCallback((toStepIndex: number) => {
    if (!isMountedRef.current) return;
    const completed = LOADING_STEPS.slice(0, toStepIndex).reduce((sum, s) => sum + s.weight, 0);
    const pct = Math.round((completed / TOTAL_WEIGHT) * 100);
    setStepIndex(toStepIndex);
    setProgress(pct);
    Animated.timing(animatedProgress, {
      toValue: pct,
      duration: 350,
      useNativeDriver: false,
    }).start();
  }, [animatedProgress]);

  const finishProgress = useCallback(() => {
    if (!isMountedRef.current) return;
    setStepIndex(LOADING_STEPS.length);
    setProgress(100);
    Animated.timing(animatedProgress, {
      toValue: 100,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [animatedProgress]);

  const recoverMissingSession = useCallback(async (error: unknown) => {
    const [activeToken, guestToken] = await Promise.all([
      authTokenStorage.get(),
      authTokenStorage.getGuest(),
    ]);

    await authTokenStorage.remove();

    if (guestToken && activeToken !== guestToken) {
      await authTokenStorage.set(guestToken);
      router.replace('/club-gate');
      return;
    }

    if (error instanceof ApiError && error.status === 404 && (!guestToken || activeToken === guestToken)) {
      await authTokenStorage.removeGuest();
    }

    router.replace('/login');
  }, []);

  const checkClub = useCallback(async () => {
    if (isCheckingRef.current) {
      return;
    }

    setErrorMessage(null);
    setIsChecking(true);
    isCheckingRef.current = true;
    advanceProgress(0);

    try {
      // Step 0: Verify session
      advanceProgress(1);
      await withTimeout(getCurrentUser(), CLUB_GATE_TIMEOUT_MS);

      // Step 1: Load club
      advanceProgress(2);
      const clubResult = await withTimeout(getMyClub(), CLUB_GATE_TIMEOUT_MS);
      const { club } = clubResult;

      if (!isMountedRef.current) return;

      if (!club) {
        finishProgress();
        router.replace('/club/create');
        return;
      }

      if (club.needsInterview) {
        finishProgress();
        router.replace('/club/interview');
        return;
      }

      // Pre-cache club data
      queryClient.setQueryData(['my-club'], clubResult);

      // Step 2: Load season (critical — standings, calendar, next match)
      advanceProgress(3);
      try {
        const seasonData = await withTimeout(getMySeason(), CLUB_GATE_TIMEOUT_MS);
        queryClient.setQueryData(['my-season'], seasonData);
      } catch {
        // Non-blocking — home screen will retry
      }

      // Steps 3-5: Load tactic, facilities, news in parallel
      advanceProgress(4);
      const [tacticResult, facilitiesResult, newsResult] = await Promise.allSettled([
        withTimeout(getMyTactic(), CLUB_GATE_TIMEOUT_MS),
        withTimeout(getMyClubFacilities(), CLUB_GATE_TIMEOUT_MS),
        withTimeout(getMyDivisionNews(), CLUB_GATE_TIMEOUT_MS),
      ]);

      if (tacticResult.status === 'fulfilled') {
        queryClient.setQueryData(['my-tactic'], tacticResult.value);
      }
      advanceProgress(5);

      if (facilitiesResult.status === 'fulfilled') {
        queryClient.setQueryData(['my-club-facilities'], facilitiesResult.value);
      }
      advanceProgress(6);

      if (newsResult.status === 'fulfilled') {
        queryClient.setQueryData(['my-division-news'], newsResult.value);
      }

      // Step 6: Final
      finishProgress();

      // Brief pause so user sees 100%
      await new Promise((resolve) => setTimeout(resolve, 400));

      if (!isMountedRef.current) return;
      router.replace('/(tabs)');
    } catch (error) {
      if (isMissingSession(error)) {
        await recoverMissingSession(error);
        return;
      }
      setErrorMessage(error instanceof ApiError ? error.message : 'Impossible de vérifier ton club.');
    } finally {
      if (isMountedRef.current) {
        setIsChecking(false);
        isCheckingRef.current = false;
      }
    }
  }, [advanceProgress, finishProgress, queryClient, recoverMissingSession]);

  useEffect(() => {
    checkClub();
    return () => {
      isMountedRef.current = false;
    };
  }, [checkClub]);

  const currentStepLabel = stepIndex < LOADING_STEPS.length
    ? LOADING_STEPS[stepIndex].label
    : 'Prêt!';

  const progressWidth = animatedProgress.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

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
            <AppText style={styles.title}>Chargement</AppText>
            <AppText style={styles.subtitle}>{currentStepLabel}</AppText>
          </View>
          <View testID="club-gate-progress" style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
          <AppText style={styles.percentText}>{progress}%</AppText>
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
  percentText: {
    color: '#8DFF1A',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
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
