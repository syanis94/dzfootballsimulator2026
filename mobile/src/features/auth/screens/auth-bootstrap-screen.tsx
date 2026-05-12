import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { GameLoadingScreen } from '@/shared/components/game-loading-screen';

import { LoginScreen } from './login-screen';

export function AuthBootstrapScreen() {
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      let shouldShowLogin = true;

      try {
        const token = await authTokenStorage.get();
        if (!isMounted) {
          return;
        }

        if (token) {
          shouldShowLogin = false;
          router.replace('/club-gate');
          return;
        }

        const guestToken = await authTokenStorage.getGuest();
        if (!isMounted) {
          return;
        }

        if (guestToken) {
          await authTokenStorage.set(guestToken);
          shouldShowLogin = false;
          router.replace('/club-gate');
          return;
        }
      } finally {
        if (isMounted && shouldShowLogin) {
          setIsCheckingSession(false);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isCheckingSession) {
    return <GameLoadingScreen label="Chargement..." />;
  }

  return <LoginScreen />;
}
