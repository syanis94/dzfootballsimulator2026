import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { confirmOtp, type OtpPurpose } from '@/features/auth/api/auth-api';
import { otpSchema, type OtpFormValues } from '@/features/auth/validation/otp-schema';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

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
    <SafeAreaView style={styles.screen}>
      <View style={styles.pitchLayer}>
        <View style={styles.pitchLine} />
        <View style={styles.pitchCircle} />
      </View>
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
            <ShieldCheck color="#F7D64A" size={44} strokeWidth={2.4} />
          </View>
          <View style={[styles.header, layout.prefersTwoColumn && styles.headerLandscape]}>
            <AppText style={styles.kicker}>Dernier contrôle VAR</AppText>
            <AppText style={styles.title}>Confirmation OTP</AppText>
            <AppText style={styles.subtitle}>
              Entre le code à 6 chiffres envoyé à {params.email ?? 'ton email'}.
            </AppText>
          </View>
        </View>

        <View style={[styles.panel, layout.prefersTwoColumn && styles.panelLandscape]}>
          <View style={[styles.inputShell, errors.code && styles.inputShellError]}>
            <Controller
              control={control}
              name="code"
              render={({ field: { onBlur, onChange, value } }) => (
                <TextInput
                  accessibilityLabel="Code de confirmation"
                  keyboardType="number-pad"
                  maxLength={6}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  placeholder="000000"
                  placeholderTextColor="#88A998"
                  style={styles.input}
                  value={value}
                />
              )}
            />
          </View>
          {errors.code && <AppText style={styles.errorText}>{errors.code.message}</AppText>}
          {submitError && <AppText style={styles.errorText}>{submitError}</AppText>}

          <Pressable
            accessibilityLabel="Confirmer le code"
            accessibilityRole="button"
            disabled={isSubmitting}
            onPress={handleSubmit(onSubmit)}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
            <AppText style={styles.primaryButtonText}>
              {isSubmitting ? 'Confirmation...' : 'Confirmer le code'}
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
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
    backgroundColor: 'rgba(3, 24, 14, 0.78)',
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 62,
    paddingHorizontal: 14,
  },
  inputShellError: {
    borderColor: '#F87171',
  },
  kicker: {
    color: '#F7D64A',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  panel: {
    backgroundColor: 'rgba(6, 33, 17, 0.9)',
    borderColor: 'rgba(220, 255, 230, 0.18)',
    borderRadius: 8,
    borderWidth: 1,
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
    backgroundColor: '#F7D64A',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 54,
  },
  primaryButtonText: {
    color: '#062111',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  screen: {
    backgroundColor: '#061E12',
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
});
