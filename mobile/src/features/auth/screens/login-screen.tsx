import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { ChevronRight, Eye, EyeOff, LockKeyhole, Mail, UserCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ImageBackground,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { startLogin } from '@/features/auth/api/auth-api';
import { loginSchema, type LoginFormValues } from '@/features/auth/validation/login-schema';
import { AppText } from '@/shared/components/app-text';
import { GameLoadingScreen } from '@/shared/components/game-loading-screen';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

const loginBackground = require('../../../../assets/background.png');

export function LoginScreen() {
  const layout = useViewportLayout();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGuestChecking, setIsGuestChecking] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const {
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onLogin = async (values: LoginFormValues) => {
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const challenge = await startLogin(values);
      router.push({
        pathname: '/otp',
        params: {
          challengeId: challenge.challengeId,
          email: challenge.email,
          purpose: challenge.purpose,
        },
      });
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : 'Connexion impossible.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const onGuest = async () => {
    setSubmitError(null);
    setIsGuestChecking(true);
    try {
      const guestToken = await authTokenStorage.getGuest();
      if (guestToken) {
        await authTokenStorage.set(guestToken);
        router.replace('/club-gate');
        return;
      }

      router.push('/guest');
    } catch {
      router.push('/guest');
    } finally {
      setIsGuestChecking(false);
    }
  };

  if (isSubmitting) {
    return <GameLoadingScreen label="Connexion..." progress={72} />;
  }

  if (isGuestChecking) {
    return <GameLoadingScreen label="Chargement..." progress={58} />;
  }

  return (
    <ImageBackground
      testID="login-background"
      resizeMode="cover"
      source={loginBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView style={styles.screen}>
        <View
          style={[
            styles.content,
            {
              maxWidth: layout.prefersTwoColumn ? 1180 : layout.maxContentWidth,
              paddingHorizontal: layout.horizontalPadding,
              paddingVertical: layout.isLandscape ? 8 : 18,
            },
          ]}>
          <View style={styles.authStack}>
            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <AppText style={styles.panelTitle}>Connexion</AppText>
                <View style={styles.panelAccent} />
              </View>

              <View style={styles.form}>
                <View style={styles.fieldBlock}>
                  <AppText style={styles.fieldLabel}>Email</AppText>
                  <View style={[styles.inputShell, errors.email && styles.inputShellError]}>
                    <Mail color="#9FB0C5" size={22} strokeWidth={2.1} />
                    <Controller
                      control={control}
                      name="email"
                      render={({ field: { onBlur, onChange, value } }) => (
                        <TextInput
                          accessibilityLabel="Email"
                          autoCapitalize="none"
                          autoComplete="email"
                          keyboardType="email-address"
                          onBlur={onBlur}
                          onChangeText={onChange}
                          placeholder="Entrez votre email"
                          placeholderTextColor="rgba(175,187,205,0.56)"
                          style={styles.input}
                          value={value}
                        />
                      )}
                    />
                  </View>
                  {errors.email && <AppText style={styles.errorText}>{errors.email.message}</AppText>}
                </View>

                <View style={styles.fieldBlock}>
                  <AppText style={styles.fieldLabel}>Mot de passe</AppText>
                  <View style={[styles.inputShell, errors.password && styles.inputShellError]}>
                    <LockKeyhole color="#9FB0C5" size={22} strokeWidth={2.1} />
                    <Controller
                      control={control}
                      name="password"
                      render={({ field: { onBlur, onChange, value } }) => (
                        <TextInput
                          accessibilityLabel="Mot de passe"
                          autoCapitalize="none"
                          onBlur={onBlur}
                          onChangeText={onChange}
                          placeholder="Entrez votre mot de passe"
                          placeholderTextColor="rgba(175,187,205,0.56)"
                          secureTextEntry={!isPasswordVisible}
                          style={styles.input}
                          value={value}
                        />
                      )}
                    />
                    <Pressable
                      accessibilityLabel={
                        isPasswordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                      }
                      accessibilityRole="button"
                      onPress={() => setIsPasswordVisible((current) => !current)}
                      style={({ pressed }) => [styles.eyeButton, pressed && styles.pressedSoft]}>
                      {isPasswordVisible ? (
                        <EyeOff color="#9FB0C5" size={22} strokeWidth={2.2} />
                      ) : (
                        <Eye color="#9FB0C5" size={22} strokeWidth={2.2} />
                      )}
                    </Pressable>
                  </View>
                  {errors.password && (
                    <AppText style={styles.errorText}>{errors.password.message}</AppText>
                  )}
                </View>
              </View>

              {submitError && <AppText style={styles.errorText}>{submitError}</AppText>}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Devenir champion"
                disabled={isSubmitting}
                onPress={handleSubmit(onLogin)}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                <AppText style={styles.primaryButtonText}>
                  {isSubmitting ? 'Envoi OTP...' : 'Devenir champion'}
                </AppText>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continuer en tant qu'invité"
              disabled={isGuestChecking}
              onPress={onGuest}
              style={({ pressed }) => [styles.guestButton, pressed && styles.pressedSoft]}>
              <View style={styles.guestIcon}>
                <UserCircle color="#EAF3FF" size={24} strokeWidth={2.4} />
              </View>
              <AppText style={styles.guestButtonText}>
                {isGuestChecking ? 'Reprise...' : "Continuer en tant qu'invité"}
              </AppText>
              <ChevronRight color="#68D63B" size={26} strokeWidth={3} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Créer un compte"
              onPress={() => router.push('/register')}
              style={({ pressed }) => [styles.registerButton, pressed && styles.pressedSoft]}>
              <AppText style={styles.registerButtonText}>Créer un compte</AppText>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  authStack: {
    alignItems: 'center',
    gap: 9,
    width: '100%',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,10,20,0.28)',
  },
  background: {
    flex: 1,
  },
  content: {
    alignItems: 'center',
    alignSelf: 'center',
    flex: 1,
    justifyContent: 'center',
    width: '100%',
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
  },
  eyeButton: {
    alignItems: 'center',
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  fieldBlock: {
    gap: 6,
  },
  fieldLabel: {
    color: '#F4F8FF',
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 16,
  },
  form: {
    gap: 8,
  },
  guestButton: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    minHeight: 36,
  },
  guestButtonText: {
    color: '#68D63B',
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 18,
  },
  guestIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(6,18,30,0.78)',
    borderColor: 'rgba(220,235,255,0.36)',
    borderRadius: 999,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  input: {
    color: '#F8FBFF',
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    minHeight: 42,
    paddingVertical: 0,
  },
  inputShell: {
    alignItems: 'center',
    backgroundColor: 'rgba(7,18,31,0.72)',
    borderColor: 'rgba(88,124,166,0.9)',
    borderRadius: 8,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 12,
    minHeight: 42,
    paddingLeft: 14,
    paddingRight: 6,
  },
  inputShellError: {
    borderColor: '#FF8A8A',
  },
  panel: {
    backgroundColor: 'rgba(6,18,30,0.88)',
    borderColor: 'rgba(118,159,205,0.48)',
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 10,
    maxWidth: 500,
    paddingHorizontal: 24,
    paddingVertical: 14,
    shadowColor: '#091828',
    shadowOffset: { height: 10, width: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 22,
    width: '100%',
  },
  panelAccent: {
    backgroundColor: '#65D13A',
    borderRadius: 999,
    height: 2,
    width: 70,
  },
  panelHeader: {
    alignItems: 'center',
    gap: 5,
  },
  panelTitle: {
    color: '#F7FAFF',
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 24,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  pressedSoft: {
    opacity: 0.72,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#64C934',
    borderColor: '#99E36B',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 46,
    shadowColor: '#58CF30',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.34,
    shadowRadius: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 23,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.28)',
    textShadowOffset: { height: 1, width: 0 },
    textShadowRadius: 2,
  },
  registerButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 22,
    paddingHorizontal: 12,
  },
  registerButtonText: {
    color: 'rgba(232,244,255,0.78)',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 17,
    textTransform: 'uppercase',
  },
  screen: {
    flex: 1,
  },
});
