import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ImageBackground, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { confirmOtp, type OtpPurpose } from '@/features/auth/api/auth-api';
import { otpSchema, type OtpFormValues } from '@/features/auth/validation/otp-schema';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

const authBackground = require('../../../../assets/background.png');

export function OtpScreen() {
  const layout = useViewportLayout();
  const params = useLocalSearchParams<{
    challengeId?: string;
    email?: string;
    purpose?: OtpPurpose;
  }>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<OtpFormValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: {
      code: '',
    },
  });

  const onSubmit = async (values: OtpFormValues) => {
    if (!params.challengeId || !params.email || !params.purpose) {
      setSubmitError('Session OTP introuvable. Recommence la connexion.');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const session = await confirmOtp({
        challengeId: params.challengeId,
        code: values.code,
        email: params.email,
        purpose: params.purpose,
      });
      await authTokenStorage.set(session.accessToken);
      router.replace('/club-gate');
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : 'Code OTP invalide.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ImageBackground testID="otp-background" resizeMode="cover" source={authBackground} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView style={styles.screen}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              maxWidth: layout.maxContentWidth,
              paddingHorizontal: layout.horizontalPadding,
              paddingVertical: layout.verticalPadding,
            },
            layout.prefersTwoColumn && styles.contentLandscape,
          ]}>
          <View style={[styles.headerColumn, layout.prefersTwoColumn && styles.headerColumnLandscape]}>
            <View style={styles.badge}>
              <ShieldCheck color="#8DFF1A" size={44} strokeWidth={2.4} />
            </View>
            <View style={[styles.header, layout.prefersTwoColumn && styles.headerLandscape]}>
              <AppText style={styles.kicker}>Sécurité du compte</AppText>
              <AppText style={styles.title}>Vérification OTP</AppText>
              <AppText style={styles.subtitle}>Entrez le code reçu par email</AppText>
            </View>
          </View>

          <View style={[styles.panel, layout.prefersTwoColumn && styles.panelLandscape]}>
            <View style={[styles.inputShell, errors.code && styles.inputShellError]}>
              <Controller
                control={control}
                name="code"
                render={({ field: { onBlur, onChange, value } }) => (
                  <TextInput
                    accessibilityLabel="Code OTP"
                    keyboardType="number-pad"
                    maxLength={6}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    placeholder="000000"
                    placeholderTextColor="rgba(175,187,205,0.56)"
                    style={styles.input}
                    value={value}
                  />
                )}
              />
            </View>
            {errors.code && <AppText style={styles.errorText}>{errors.code.message}</AppText>}
            {submitError && <AppText style={styles.errorText}>{submitError}</AppText>}

            <Pressable
              accessibilityLabel="Vérifier le code"
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={handleSubmit(onSubmit)}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
              <AppText style={styles.primaryButtonText}>
                {isSubmitting ? 'Vérification...' : 'Vérifier le code'}
              </AppText>
            </Pressable>

            <Pressable
              accessibilityLabel="Renvoyer le code"
              accessibilityRole="button"
              onPress={() => router.back()}
              style={({ pressed }) => [styles.resendButton, pressed && styles.pressed]}>
              <AppText style={styles.resendButtonText}>Renvoyer le code</AppText>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,10,20,0.34)',
  },
  background: {
    flex: 1,
  },
  content: {
    alignSelf: 'center',
    flexGrow: 1,
    gap: 22,
    justifyContent: 'center',
    width: '100%',
  },
  contentLandscape: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 30,
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    lineHeight: 16,
  },
  header: {
    alignItems: 'center',
    gap: 8,
  },
  headerColumn: {
    gap: 18,
  },
  headerColumnLandscape: {
    flex: 1,
    maxWidth: 480,
  },
  headerLandscape: {
    alignItems: 'flex-start',
  },
  input: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0,
    minHeight: 58,
    textAlign: 'center',
  },
  inputShell: {
    backgroundColor: 'rgba(7,18,31,0.72)',
    borderColor: 'rgba(88,124,166,0.9)',
    borderRadius: 8,
    borderWidth: 1.5,
    minHeight: 62,
    paddingHorizontal: 14,
  },
  inputShellError: {
    borderColor: '#F87171',
  },
  kicker: {
    color: '#8DFF1A',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  panel: {
    backgroundColor: 'rgba(6,18,30,0.88)',
    borderColor: 'rgba(118,159,205,0.48)',
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 14,
    padding: 18,
  },
  panelLandscape: {
    flex: 1,
    maxWidth: 420,
    minWidth: 340,
  },
  pitchCircle: {
    alignSelf: 'center',
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    borderWidth: 2,
    height: 138,
    position: 'absolute',
    top: '42%',
    width: 138,
  },
  pitchLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#061E12',
    pointerEvents: 'none',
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
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#64C934',
    borderColor: '#99E36B',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 54,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  screen: {
    flex: 1,
  },
  subtitle: {
    color: '#D6F6DE',
    fontSize: 15,
    lineHeight: 21,
    maxWidth: 320,
    textAlign: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    lineHeight: 38,
    textAlign: 'center',
  },
  resendButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 24,
  },
  resendButtonText: {
    color: 'rgba(232,244,255,0.78)',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 17,
    textTransform: 'uppercase',
  },
});
