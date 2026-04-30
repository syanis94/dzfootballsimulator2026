import { router } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getMyClub } from '@/features/clubs/api/clubs-api';
import { AppText } from '@/shared/components/app-text';

export function ClubGateScreen() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function checkClub() {
    setErrorMessage(null);
    try {
      const { club } = await getMyClub();
      router.replace(club ? '/(tabs)' : '/club/create');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await authTokenStorage.remove();
        router.replace('/login');
        return;
      }
      setErrorMessage('Impossible de vérifier ton club.');
    }
  }

  useEffect(() => {
    checkClub();
  }, []);

  return (
    <View style={styles.screen}>
      <View style={styles.pitchLine} />
      <ShieldCheck color="#F7D64A" size={46} strokeWidth={2.4} />
      <ActivityIndicator color="#F7D64A" />
      <AppText style={styles.title}>Vérification du club</AppText>
      {errorMessage && (
        <>
          <AppText style={styles.errorText}>{errorMessage}</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Réessayer"
            onPress={checkClub}
            style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
            <AppText style={styles.retryText}>Réessayer</AppText>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  errorText: {
    color: '#FFB4B4',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  pitchLine: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    height: 2,
    position: 'absolute',
    top: '50%',
    width: '100%',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },
  retryButton: {
    alignItems: 'center',
    backgroundColor: '#F7D64A',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 18,
  },
  retryText: {
    color: '#062111',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  screen: {
    alignItems: 'center',
    backgroundColor: '#061E12',
    flex: 1,
    gap: 14,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
});
