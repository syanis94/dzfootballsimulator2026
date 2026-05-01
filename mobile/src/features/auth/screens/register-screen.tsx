import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { ArrowLeft, Mail, ShieldCheck, UserRound } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Controller, type Control, useForm } from 'react-hook-form';
import { ImageBackground, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { registerManager } from '@/features/auth/api/auth-api';
import {
  registerSchema,
  type RegisterFormValues,
} from '@/features/auth/validation/register-schema';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

const authBackground = require('../../../../assets/background.png');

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
    <ImageBackground
      testID="register-background"
      resizeMode="cover"
      source={authBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView style={styles.screen}>
        <View
          testID="register-fixed-layout"
          style={[
            styles.content,
            {
              maxWidth: layout.maxContentWidth,
              paddingHorizontal: layout.horizontalPadding,
              paddingVertical: Math.min(layout.verticalPadding, 12),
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
              <ShieldCheck color="#8DFF1A" size={42} strokeWidth={2.4} />
              <AppText style={styles.kicker}>Nouveau manager</AppText>
              <AppText style={styles.title}>Créer votre compte</AppText>
              <AppText style={styles.subtitle}>Entrez vos informations pour créer votre club.</AppText>
            </View>

            <View style={[styles.panel, layout.prefersTwoColumn && styles.panelLandscape]}>
              <AuthInput
                accessibilityLabel="Nom d'utilisateur"
                control={control}
                error={errors.managerName?.message}
                icon={<UserRound color="#9FB0C5" size={19} />}
                name="managerName"
                placeholder="Nom d'utilisateur"
              />
              <AuthInput
                accessibilityLabel="Email"
                autoCapitalize="none"
                control={control}
                error={errors.email?.message}
                icon={<Mail color="#9FB0C5" size={19} />}
                keyboardType="email-address"
                name="email"
                placeholder="Email"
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
                accessibilityLabel="Confirmer le mot de passe"
                control={control}
                error={errors.confirmPassword?.message}
                name="confirmPassword"
                placeholder="Confirmer le mot de passe"
                secureTextEntry
              />
              {submitError && <AppText style={styles.errorText}>{submitError}</AppText>}

              <Pressable
                accessibilityLabel="Créer mon club"
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={handleSubmit(onSubmit)}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                <AppText style={styles.primaryButtonText}>
                  {isSubmitting ? 'Envoi...' : 'Créer mon club'}
                </AppText>
              </Pressable>

              <Pressable
                accessibilityLabel="Déjà un compte ? Connexion"
                accessibilityRole="button"
                onPress={() => router.replace('/login')}
                style={({ pressed }) => [styles.loginLink, pressed && styles.pressed]}>
                <AppText style={styles.loginLinkText}>Déjà un compte ? Connexion</AppText>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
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
    backgroundColor: 'rgba(6,18,30,0.74)',
    borderColor: 'rgba(232,255,240,0.36)',
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,10,20,0.34)',
  },
  background: {
    flex: 1,
  },
  content: {
    alignItems: 'stretch',
    alignSelf: 'center',
    flex: 1,
    gap: 10,
    justifyContent: 'center',
    width: '100%',
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    lineHeight: 16,
  },
  fieldBlock: {
    gap: 4,
  },
  header: {
    alignItems: 'center',
    flex: 1,
    gap: 5,
  },
  headerLandscape: {
    alignItems: 'flex-start',
    maxWidth: 360,
  },
  input: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 14,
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
    gap: 8,
    minHeight: 42,
    paddingHorizontal: 12,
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
  mainLayout: {
    gap: 12,
  },
  mainLayoutLandscape: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 18,
  },
  panel: {
    backgroundColor: 'rgba(6,18,30,0.88)',
    borderColor: 'rgba(118,159,205,0.48)',
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 8,
    padding: 12,
  },
  panelLandscape: {
    flex: 1,
    maxWidth: 440,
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
    minHeight: 42,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  screen: {
    flex: 1,
  },
  subtitle: {
    color: '#D6F6DE',
    fontSize: 13,
    lineHeight: 18,
    maxWidth: 300,
    textAlign: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 29,
    textAlign: 'center',
  },
  loginLink: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 20,
  },
  loginLinkText: {
    color: 'rgba(232,244,255,0.78)',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 15,
    textTransform: 'uppercase',
  },
});
