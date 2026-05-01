import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { ArrowLeft, Gamepad2, Link, UserRound } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ImageBackground, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { continueAsGuest } from '@/features/auth/api/auth-api';
import { guestSchema, type GuestFormValues } from '@/features/auth/validation/guest-schema';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

const guestBackground = require('../../../../assets/background.png');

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
    <ImageBackground
      testID="guest-background"
      resizeMode="cover"
      source={guestBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView style={styles.screen}>
        <View
          testID="guest-fixed-layout"
          style={[
            styles.content,
            {
              maxWidth: layout.prefersTwoColumn ? 1180 : layout.maxContentWidth,
              paddingHorizontal: layout.horizontalPadding,
              paddingVertical: layout.isLandscape ? 8 : 18,
            },
          ]}>
          <Pressable
            accessibilityLabel="Retour connexion"
            accessibilityRole="button"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressedSoft]}>
            <ArrowLeft color="#E8FFF0" size={20} />
          </Pressable>

          <View style={[styles.mainLayout, layout.prefersTwoColumn && styles.mainLayoutLandscape]}>
            <View style={[styles.header, layout.prefersTwoColumn && styles.headerLandscape]}>
              <UserRound color="#8DFF1A" size={42} strokeWidth={2.4} />
              <AppText style={styles.kicker}>Entrée rapide</AppText>
              <AppText style={styles.title}>Mode invité</AppText>
              <AppText style={styles.subtitle}>
                Choisis ton nom de manager pour commencer tout de suite.
              </AppText>
            </View>

            <View style={[styles.panel, layout.prefersTwoColumn && styles.panelLandscape]}>
              <View style={styles.panelHeader}>
                <AppText style={styles.panelTitle}>Manager invité</AppText>
                <View style={styles.panelAccent} />
              </View>

              <View style={styles.notice}>
                <Link color="#8DFF1A" size={18} strokeWidth={2.5} />
                <AppText style={styles.noticeText}>
                  Tu pourras lier ce profil à un email à tout moment pour garder ta progression.
                </AppText>
              </View>

              <View style={styles.fieldBlock}>
                <AppText style={styles.fieldLabel}>Nom du manager</AppText>
                <View style={[styles.inputShell, errors.managerName && styles.inputShellError]}>
                  <UserRound color="#9FB0C5" size={19} />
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
                        placeholderTextColor="rgba(175,187,205,0.56)"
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
                <Gamepad2 color="#FFFFFF" size={20} strokeWidth={2.6} />
                <AppText style={styles.primaryButtonText}>
                  {isSubmitting ? 'Entrée...' : 'Entrer en invité'}
                </AppText>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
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
    backgroundColor: 'rgba(0,10,20,0.3)',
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
    fontWeight: '700',
    lineHeight: 16,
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
  notice: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  noticeText: {
    color: 'rgba(232,244,255,0.78)',
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
  },
  panel: {
    backgroundColor: 'rgba(6,18,30,0.88)',
    borderColor: 'rgba(118,159,205,0.48)',
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 10,
    padding: 12,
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
  panelLandscape: {
    flex: 1,
    maxWidth: 440,
    minWidth: 340,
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
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    minHeight: 46,
    shadowColor: '#58CF30',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.34,
    shadowRadius: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 21,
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
});
