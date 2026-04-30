import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { ArrowLeft, Mail, ShieldCheck, UserRound } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Controller, type Control, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { registerManager } from '@/features/auth/api/auth-api';
import {
  registerSchema,
  type RegisterFormValues,
} from '@/features/auth/validation/register-schema';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

export function RegisterScreen() {
  const layout = useViewportLayout();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      confirmPassword: '',
      email: '',
      managerName: '',
      password: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const challenge = await registerManager({
        email: values.email,
        managerName: values.managerName,
        password: values.password,
      });
      router.push({
        pathname: '/otp',
        params: {
          challengeId: challenge.challengeId,
          email: challenge.email,
          purpose: challenge.purpose,
        },
      });
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : 'Impossible de créer le compte.');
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
        ]}>
        <Pressable
          accessibilityLabel="Retour"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.backButton}>
          <ArrowLeft color="#E8FFF0" size={20} />
        </Pressable>

        <View style={[styles.mainLayout, layout.prefersTwoColumn && styles.mainLayoutLandscape]}>
          <View style={[styles.header, layout.prefersTwoColumn && styles.headerLandscape]}>
            <ShieldCheck color="#F7D64A" size={42} strokeWidth={2.4} />
            <AppText style={styles.kicker}>Nouveau manager</AppText>
            <AppText style={styles.title}>Créer ton club</AppText>
            <AppText style={styles.subtitle}>
              Inscris ton manager, confirme l’email par OTP et entre dans le championnat.
            </AppText>
          </View>

          <View style={[styles.panel, layout.prefersTwoColumn && styles.panelLandscape]}>
            <AuthInput
              accessibilityLabel="Nom du manager"
              control={control}
              error={errors.managerName?.message}
              icon={<UserRound color="#B6F4C5" size={19} />}
              name="managerName"
              placeholder="Nom du manager"
            />
            <AuthInput
              accessibilityLabel="Email"
              autoCapitalize="none"
              control={control}
              error={errors.email?.message}
              icon={<Mail color="#B6F4C5" size={19} />}
              keyboardType="email-address"
              name="email"
              placeholder="manager@club.dz"
            />
            <AuthInput
              accessibilityLabel="Mot de passe"
              control={control}
              error={errors.password?.message}
              name="password"
              placeholder="Mot de passe"
              secureTextEntry
            />
            <AuthInput
              accessibilityLabel="Confirmation du mot de passe"
              control={control}
              error={errors.confirmPassword?.message}
              name="confirmPassword"
              placeholder="Confirmer le mot de passe"
              secureTextEntry
            />

            {submitError && <AppText style={styles.errorText}>{submitError}</AppText>}

            <Pressable
              accessibilityLabel="Envoyer le code OTP"
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={handleSubmit(onSubmit)}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
              <AppText style={styles.primaryButtonText}>
                {isSubmitting ? 'Envoi...' : 'Envoyer le code OTP'}
              </AppText>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function AuthInput({
  accessibilityLabel,
  autoCapitalize,
  control,
  error,
  icon,
  keyboardType,
  name,
  placeholder,
  secureTextEntry,
}: {
  accessibilityLabel: string;
  autoCapitalize?: 'none';
  control: Control<RegisterFormValues>;
  error?: string;
  icon?: ReactNode;
  keyboardType?: 'email-address';
  name: keyof RegisterFormValues;
  placeholder: string;
  secureTextEntry?: boolean;
}) {
  return (
    <View style={styles.fieldBlock}>
      <View style={[styles.inputShell, error && styles.inputShellError]}>
        {icon}
        <Controller
          control={control}
          name={name}
          render={({ field: { onBlur, onChange, value } }) => (
            <TextInput
              accessibilityLabel={accessibilityLabel}
              autoCapitalize={autoCapitalize}
              keyboardType={keyboardType}
              onBlur={onBlur}
              onChangeText={onChange}
              placeholder={placeholder}
              placeholderTextColor="#88A998"
              secureTextEntry={secureTextEntry}
              style={styles.input}
              value={value}
            />
          )}
        />
      </View>
      {error && <AppText style={styles.errorText}>{error}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignItems: 'center',
    borderColor: 'rgba(232,255,240,0.26)',
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  content: {
    alignSelf: 'center',
    flexGrow: 1,
    gap: 20,
    justifyContent: 'center',
    width: '100%',
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    lineHeight: 16,
  },
  fieldBlock: {
    gap: 6,
  },
  header: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  headerLandscape: {
    alignItems: 'flex-start',
    maxWidth: 420,
  },
  input: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 16,
    minHeight: 50,
  },
  inputShell: {
    alignItems: 'center',
    backgroundColor: 'rgba(3, 24, 14, 0.78)',
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 54,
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
  mainLayout: {
    gap: 20,
  },
  mainLayoutLandscape: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 28,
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
    maxWidth: 480,
    minWidth: 380,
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
