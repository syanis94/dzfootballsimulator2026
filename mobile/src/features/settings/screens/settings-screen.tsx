import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { useAppTheme } from '@/core/theme/use-app-theme';
import { useSettingsStore } from '@/features/settings/state/settings-store';
import { profileSchema, type ProfileFormValues } from '@/features/settings/validation/profile-schema';
import { AppCard } from '@/shared/components/app-card';
import { AppText } from '@/shared/components/app-text';
import { Screen } from '@/shared/components/screen';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

export function SettingsScreen() {
  const { colors, spacing } = useAppTheme();
  const layout = useViewportLayout();
  const displayName = useSettingsStore((state) => state.displayName);
  const notificationsEnabled = useSettingsStore((state) => state.notificationsEnabled);
  const setDisplayName = useSettingsStore((state) => state.setDisplayName);
  const setNotificationsEnabled = useSettingsStore((state) => state.setNotificationsEnabled);

  const {
    control,
    formState: { errors },
    handleSubmit,
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName,
    },
  });

  const onSubmit = (values: ProfileFormValues) => {
    setDisplayName(values.displayName.trim());
  };

  return (
    <Screen>
      <View style={styles.titleBlock}>
        <AppText variant="eyebrow">Preferences</AppText>
        <AppText variant="title">Reglages</AppText>
      </View>

      <View style={[styles.settingsGrid, layout.prefersTwoColumn && styles.settingsGridLandscape]}>
        <AppCard style={[styles.settingsCard, { gap: spacing.lg }]}>
          <View style={{ gap: spacing.sm }}>
            <AppText variant="subtitle">Profil</AppText>
            <Controller
              control={control}
              name="displayName"
              render={({ field: { onBlur, onChange, value } }) => (
                <TextInput
                  accessibilityLabel="Nom d'affichage"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  placeholder="Nom d'affichage"
                  placeholderTextColor={colors.mutedForeground}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: errors.displayName ? colors.danger : colors.border,
                      color: colors.foreground,
                    },
                  ]}
                  value={value}
                />
              )}
            />
            {errors.displayName && (
              <AppText style={{ color: colors.danger }}>{errors.displayName.message}</AppText>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={handleSubmit(onSubmit)}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: colors.primary, opacity: pressed ? 0.75 : 1 },
            ]}>
            <AppText style={{ color: colors.primaryForeground, fontWeight: '700' }}>
              Enregistrer
            </AppText>
          </Pressable>
        </AppCard>

        <AppCard style={styles.settingsCard}>
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceText}>
              <AppText variant="subtitle">Notifications</AppText>
              <AppText variant="muted">Preference persistante avec Zustand et AsyncStorage.</AppText>
            </View>
            <Switch
              onValueChange={setNotificationsEnabled}
              thumbColor={colors.surface}
              trackColor={{ false: colors.border, true: colors.accent }}
              value={notificationsEnabled}
            />
          </View>
        </AppCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  preferenceRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
    justifyContent: 'space-between',
  },
  preferenceText: {
    flex: 1,
    gap: 4,
  },
  primaryButton: {
    alignItems: 'center',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 48,
  },
  settingsCard: {
    flex: 1,
  },
  settingsGrid: {
    gap: 16,
  },
  settingsGridLandscape: {
    alignItems: 'flex-start',
    flexDirection: 'row',
  },
  titleBlock: {
    gap: 4,
  },
});
