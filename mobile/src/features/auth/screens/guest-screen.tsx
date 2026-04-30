import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { ArrowLeft, Gamepad2, Link, UserRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { continueAsGuest } from '@/features/auth/api/auth-api';
import { guestSchema, type GuestFormValues } from '@/features/auth/validation/guest-schema';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

export function GuestScreen() {
  const layout = useViewportLayout();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<GuestFormValues>({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      managerName: '',
    },
  });

  useEffect(() => {
    let isMounted = true;

    async function resumeGuest() {
      const guestToken = await authTokenStorage.getGuest();
      if (!isMounted || !guestToken) {
        return;
      }

      await authTokenStorage.set(guestToken);
      if (isMounted) {
        router.replace('/club-gate');
      }
    }

    resumeGuest();

    return () => {
      isMounted = false;
    };
  }, []);

  const onSubmit = async (values: GuestFormValues) => {
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const guestToken = await authTokenStorage.getGuest();
      if (guestToken) {
        await authTokenStorage.set(guestToken);
        router.replace('/club-gate');
        return;
      }

      const session = await continueAsGuest({ managerName: values.managerName });
      await authTokenStorage.set(session.accessToken);
      await authTokenStorage.rememberGuest(session.accessToken);
      router.replace('/club-gate');
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : 'Mode invité indisponible.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.pitchLayer}>
        <View style={styles.pitchLine} />
        <View style={styles.pitchCircle} />
        <View style={styles.penaltyBox} />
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
          accessibilityLabel="Retour connexion"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <ArrowLeft color="#E8FFF0" size={20} strokeWidth={2.5} />
        </Pressable>

        <View style={[styles.mainLayout, layout.prefersTwoColumn && styles.mainLayoutLandscape]}>
          <View style={[styles.header, layout.prefersTwoColumn && styles.headerLandscape]}>
            <View style={styles.badge}>
              <UserRound color="#FFFFFF" size={34} strokeWidth={2.4} />
            </View>
            <AppText style={styles.kicker}>Entrée rapide</AppText>
            <AppText style={styles.title}>Mode invité</AppText>
            <AppText style={styles.subtitle}>
              Choisis ton nom de manager pour commencer tout de suite.
            </AppText>
          </View>

          <View style={[styles.panel, layout.prefersTwoColumn && styles.panelLandscape]}>
            <View style={styles.notice}>
              <Link color="#F7D64A" size={18} strokeWidth={2.6} />
              <AppText style={styles.noticeText}>
                Tu pourras lier ce profil à un email à tout moment pour garder ta progression.
              </AppText>
            </View>

            <View style={styles.fieldBlock}>
              <View style={[styles.inputShell, errors.managerName && styles.inputShellError]}>
                <UserRound color="#B6F4C5" size={19} />
                <Controller
                  control={control}
                  name="managerName"
                  render={({ field: { onBlur, onChange, value } }) => (
                    <TextInput
                      accessibilityLabel="Nom du manager invité"
                      autoCapitalize="words"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      placeholder="Manager DZ"
                      placeholderTextColor="#88A998"
                      style={styles.input}
                      value={value}
                    />
                  )}
                />
              </View>
              {errors.managerName && (
                <AppText style={styles.errorText}>{errors.managerName.message}</AppText>
              )}
            </View>

            {submitError && <AppText style={styles.errorText}>{submitError}</AppText>}

            <Pressable
              accessibilityLabel="Entrer en invité"
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={handleSubmit(onSubmit)}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
              <Gamepad2 color="#062111" size={20} strokeWidth={2.6} />
              <AppText style={styles.primaryButtonText}>
                {isSubmitting ? 'Entrée...' : 'Entrer en invité'}
              </AppText>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignItems: 'center',
    borderColor: 'rgba(232,255,240,0.28)',
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  badge: {
    alignItems: 'center',
    backgroundColor: '#087C3B',
    borderColor: '#E6FFF0',
    borderRadius: 8,
    borderWidth: 2,
    height: 72,
    justifyContent: 'center',
    width: 72,
  },
  content: {
    alignSelf: 'center',
    flexGrow: 1,
    gap: 22,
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
    maxWidth: 430,
  },
  input: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 16,
    minHeight: 50,
    paddingVertical: 0,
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
    gap: 22,
  },
  mainLayoutLandscape: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 28,
  },
  notice: {
    alignItems: 'center',
    backgroundColor: 'rgba(247, 214, 74, 0.1)',
    borderColor: 'rgba(247, 214, 74, 0.34)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  noticeText: {
    color: '#FFF4B8',
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  panel: {
    backgroundColor: 'rgba(6, 33, 17, 0.9)',
    borderColor: 'rgba(220, 255, 230, 0.18)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 16,
    padding: 18,
  },
  panelLandscape: {
    flex: 1,
    maxWidth: 470,
    minWidth: 360,
  },
  penaltyBox: {
    alignSelf: 'center',
    borderColor: 'rgba(255,255,255,0.16)',
    borderTopWidth: 0,
    borderWidth: 2,
    bottom: 0,
    height: 92,
    position: 'absolute',
    width: '58%',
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
    flexDirection: 'row',
    gap: 10,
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
    maxWidth: 310,
    textAlign: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 39,
    textAlign: 'center',
  },
});
