import { router } from 'expo-router';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  LogOut,
  MapPin,
  Shield,
  Shirt,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { createClub, type CreateClubInput } from '@/features/clubs/api/clubs-api';
import {
  awayKitOptions,
  crestOptions,
  homeKitOptions,
  wilayaOptions,
  type ClubChoice,
} from '@/features/clubs/data/club-options';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

const TOTAL_STEPS = 5;

const initialForm: CreateClubInput = {
  awayKitId: '',
  city: '',
  crestId: '',
  homeKitId: '',
  name: '',
  stadiumName: '',
  ultrasName: '',
  wilaya: '',
};

export function ClubCreationScreen() {
  const layout = useViewportLayout();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<CreateClubInput>(initialForm);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedWilaya = useMemo(
    () => wilayaOptions.find((wilaya) => wilaya.name === form.wilaya),
    [form.wilaya],
  );

  const updateField = <Key extends keyof CreateClubInput>(
    key: Key,
    value: CreateClubInput[Key],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const logout = async () => {
    await authTokenStorage.remove();
    router.replace('/login');
  };

  const nextStep = () => {
    const error = validateStep(step, form);
    if (error) {
      setErrorMessage(error);
      return;
    }

    setErrorMessage(null);
    setStep((current) => Math.min(current + 1, TOTAL_STEPS - 1));
  };

  const previousStep = () => {
    setErrorMessage(null);
    setStep((current) => Math.max(current - 1, 0));
  };

  const submit = async () => {
    const error = validateStep(step, form);
    if (error) {
      setErrorMessage(error);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await createClub(form);
      router.replace('/(tabs)');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await authTokenStorage.remove();
        router.replace('/login');
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        router.replace('/(tabs)');
        return;
      }
      setErrorMessage(error instanceof ApiError ? error.message : 'Création du club impossible.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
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
        <View style={styles.topBar}>
          <View style={styles.titleBlock}>
            <AppText style={styles.kicker}>Étape {step + 1} sur {TOTAL_STEPS}</AppText>
            <AppText style={styles.title}>Création du club</AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Se déconnecter"
            onPress={logout}
            style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}>
            <LogOut color="#FFB4B4" size={20} strokeWidth={2.5} />
          </Pressable>
        </View>

        <View style={styles.progressTrack}>
          {Array.from({ length: TOTAL_STEPS }).map((_, index) => (
            <View
              key={index}
              style={[styles.progressDot, index <= step ? styles.progressDotActive : null]}
            />
          ))}
        </View>

        <View style={[styles.panel, layout.prefersTwoColumn && styles.panelLandscape]}>
          {step === 0 && (
            <View style={styles.stepContent}>
              <SectionHeader
                icon={<Shield color="#F7D64A" size={24} />}
                subtitle="Pose l'identité de ton projet avant le premier coup d'envoi."
                title="Identité"
              />
              <Field
                label="Nom du club"
                onChangeText={(value) => updateField('name', value)}
                placeholder="DZ United"
                value={form.name}
              />
              <Field
                label="Nom du stade"
                onChangeText={(value) => updateField('stadiumName', value)}
                placeholder="Stade des Champions"
                value={form.stadiumName}
              />
              <Field
                label="Nom des ultras"
                onChangeText={(value) => updateField('ultrasName', value)}
                placeholder="Ultras El Khadra"
                value={form.ultrasName}
              />
            </View>
          )}

          {step === 1 && (
            <View style={styles.stepContent}>
              <SectionHeader
                icon={<MapPin color="#F7D64A" size={24} />}
                subtitle="Choisis la base de ton club en Algérie."
                title="Wilaya et ville"
              />
              <AppText style={styles.choiceLabel}>Wilaya</AppText>
              <View style={styles.choiceGrid}>
                {wilayaOptions.map((wilaya) => (
                  <Chip
                    key={wilaya.name}
                    label={wilaya.name}
                    selected={form.wilaya === wilaya.name}
                    onPress={() => setForm((current) => ({ ...current, wilaya: wilaya.name, city: '' }))}
                  />
                ))}
              </View>

              <AppText style={styles.choiceLabel}>Ville</AppText>
              <View style={styles.choiceGrid}>
                {(selectedWilaya?.cities ?? []).map((city) => (
                  <Chip
                    key={city}
                    label={city}
                    selected={form.city === city}
                    onPress={() => updateField('city', city)}
                  />
                ))}
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepContent}>
              <SectionHeader
                icon={<Flag color="#F7D64A" size={24} />}
                subtitle="Sélectionne un écusson provisoire. Tu pourras le remplacer plus tard."
                title="Écusson"
              />
              <View style={styles.cardGrid}>
                {crestOptions.map((crest) => (
                  <CrestCard
                    key={crest.id}
                    choice={crest}
                    selected={form.crestId === crest.id}
                    onPress={() => updateField('crestId', crest.id)}
                  />
                ))}
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepContent}>
              <SectionHeader
                icon={<Shirt color="#F7D64A" size={24} />}
                subtitle="Choisis les tenues de départ pour domicile et extérieur."
                title="Maillots"
              />
              <AppText style={styles.choiceLabel}>Domicile</AppText>
              <View style={styles.cardGrid}>
                {homeKitOptions.map((kit) => (
                  <KitCard
                    key={kit.id}
                    choice={kit}
                    selected={form.homeKitId === kit.id}
                    onPress={() => updateField('homeKitId', kit.id)}
                  />
                ))}
              </View>

              <AppText style={styles.choiceLabel}>Extérieur</AppText>
              <View style={styles.cardGrid}>
                {awayKitOptions.map((kit) => (
                  <KitCard
                    key={kit.id}
                    choice={kit}
                    selected={form.awayKitId === kit.id}
                    onPress={() => updateField('awayKitId', kit.id)}
                  />
                ))}
              </View>
            </View>
          )}

          {step === 4 && (
            <View style={styles.stepContent}>
              <SectionHeader
                icon={<Check color="#F7D64A" size={24} />}
                subtitle="Dernière vérification avant d’entrer dans le menu de jeu."
                title="Validation"
              />
              <SummaryRow label="Club" value={form.name} />
              <SummaryRow label="Stade" value={form.stadiumName} />
              <SummaryRow label="Ultras" value={form.ultrasName} />
              <SummaryRow label="Localisation" value={`${form.city}, ${form.wilaya}`} />
              <SummaryRow label="Écusson" value={findChoiceName(crestOptions, form.crestId)} />
              <SummaryRow label="Domicile" value={findChoiceName(homeKitOptions, form.homeKitId)} />
              <SummaryRow label="Extérieur" value={findChoiceName(awayKitOptions, form.awayKitId)} />
            </View>
          )}

          {errorMessage && <AppText style={styles.errorText}>{errorMessage}</AppText>}

          <View style={styles.actions}>
            {step > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Étape précédente"
                onPress={previousStep}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                <ChevronLeft color="#E8FFF0" size={20} strokeWidth={2.5} />
                <AppText style={styles.secondaryButtonText}>Retour</AppText>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={step === TOTAL_STEPS - 1 ? 'Valider le club' : 'Étape suivante'}
              disabled={isSubmitting}
              onPress={step === TOTAL_STEPS - 1 ? submit : nextStep}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
              <AppText style={styles.primaryButtonText}>
                {isSubmitting ? 'Création...' : step === TOTAL_STEPS - 1 ? 'Valider le club' : 'Suivant'}
              </AppText>
              {step === TOTAL_STEPS - 1 ? (
                <Check color="#062111" size={20} strokeWidth={2.6} />
              ) : (
                <ChevronRight color="#062111" size={20} strokeWidth={2.6} />
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({
  icon,
  subtitle,
  title,
}: {
  icon: React.ReactNode;
  subtitle: string;
  title: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>{icon}</View>
      <View style={styles.sectionText}>
        <AppText style={styles.sectionTitle}>{title}</AppText>
        <AppText style={styles.sectionSubtitle}>{subtitle}</AppText>
      </View>
    </View>
  );
}

function Field({
  label,
  onChangeText,
  placeholder,
  value,
}: {
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <View style={styles.fieldBlock}>
      <AppText style={styles.choiceLabel}>{label}</AppText>
      <View style={styles.inputShell}>
        <TextInput
          accessibilityLabel={label}
          autoCapitalize="words"
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#88A998"
          style={styles.input}
          value={value}
        />
      </View>
    </View>
  );
}

function Chip({
  label,
  onPress,
  selected,
}: {
  label: string;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}>
      <AppText style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</AppText>
    </Pressable>
  );
}

function CrestCard({
  choice,
  onPress,
  selected,
}: {
  choice: ClubChoice;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={choice.name}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choiceCard,
        selected && styles.choiceCardSelected,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.crestPreview, { backgroundColor: choice.primary, borderColor: choice.accent }]}>
        <Shield color={choice.accent} size={24} strokeWidth={2.4} />
      </View>
      <AppText style={styles.choiceCardText}>{choice.name}</AppText>
    </Pressable>
  );
}

function KitCard({
  choice,
  onPress,
  selected,
}: {
  choice: ClubChoice;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={choice.name}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choiceCard,
        selected && styles.choiceCardSelected,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.kitPreview, { backgroundColor: choice.primary }]}>
        <View style={[styles.kitStripe, { backgroundColor: choice.accent }]} />
      </View>
      <AppText style={styles.choiceCardText}>{choice.name}</AppText>
    </Pressable>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <AppText style={styles.summaryLabel}>{label}</AppText>
      <AppText style={styles.summaryValue}>{value}</AppText>
    </View>
  );
}

function validateStep(step: number, form: CreateClubInput) {
  if (step === 0) {
    if (form.name.trim().length < 2) return 'Entre un nom de club valide.';
    if (form.stadiumName.trim().length < 2) return 'Entre un nom de stade valide.';
    if (form.ultrasName.trim().length < 2) return 'Entre un nom des ultras valide.';
  }
  if (step === 1 && (!form.wilaya || !form.city)) {
    return 'Choisis une wilaya puis une ville.';
  }
  if (step === 2 && !form.crestId) {
    return 'Choisis un écusson.';
  }
  if (step === 3 && (!form.homeKitId || !form.awayKitId)) {
    return 'Choisis un maillot domicile et un maillot extérieur.';
  }
  if (step === 4) {
    const everyValueFilled = Object.values(form).every((value) => value.trim().length > 0);
    if (!everyValueFilled) return 'Complète toutes les étapes avant de valider.';
  }
  return null;
}

function findChoiceName(choices: ClubChoice[], id: string) {
  return choices.find((choice) => choice.id === id)?.name ?? 'Non choisi';
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  choiceCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(3, 24, 14, 0.78)',
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: 150,
    flexGrow: 1,
    gap: 8,
    minHeight: 104,
    padding: 10,
  },
  choiceCardSelected: {
    borderColor: '#F7D64A',
    borderWidth: 2,
  },
  choiceCardText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 16,
    textAlign: 'center',
  },
  choiceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceLabel: {
    color: '#B6F4C5',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  chip: {
    borderColor: 'rgba(232,255,240,0.28)',
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chipSelected: {
    backgroundColor: '#F7D64A',
    borderColor: '#F7D64A',
  },
  chipText: {
    color: '#E8FFF0',
    fontSize: 13,
    fontWeight: '800',
  },
  chipTextSelected: {
    color: '#062111',
  },
  content: {
    alignSelf: 'center',
    flexGrow: 1,
    gap: 18,
    paddingBottom: 34,
    width: '100%',
  },
  crestPreview: {
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 2,
    height: 54,
    justifyContent: 'center',
    width: 54,
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    lineHeight: 16,
  },
  fieldBlock: {
    gap: 7,
  },
  input: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 16,
    minHeight: 50,
    paddingVertical: 0,
  },
  inputShell: {
    backgroundColor: 'rgba(3, 24, 14, 0.78)',
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 54,
    paddingHorizontal: 14,
  },
  kicker: {
    color: '#F7D64A',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  kitPreview: {
    borderColor: 'rgba(255,255,255,0.38)',
    borderRadius: 8,
    borderWidth: 1,
    height: 54,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 54,
  },
  kitStripe: {
    height: 14,
    width: '100%',
  },
  logoutButton: {
    alignItems: 'center',
    borderColor: 'rgba(255,180,180,0.36)',
    borderRadius: 8,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  panel: {
    backgroundColor: 'rgba(6, 33, 17, 0.92)',
    borderColor: 'rgba(220, 255, 230, 0.18)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 16,
    padding: 16,
  },
  panelLandscape: {
    alignSelf: 'center',
    width: '100%',
  },
  pitchCircle: {
    alignSelf: 'center',
    borderColor: 'rgba(255,255,255,0.12)',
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
    backgroundColor: 'rgba(255,255,255,0.12)',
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
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 52,
  },
  primaryButtonText: {
    color: '#062111',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  progressDot: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 999,
    flex: 1,
    height: 6,
  },
  progressDotActive: {
    backgroundColor: '#F7D64A',
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  safeArea: {
    backgroundColor: '#061E12',
    flex: 1,
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: 'rgba(232,255,240,0.32)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 14,
  },
  secondaryButtonText: {
    color: '#E8FFF0',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  sectionIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(247, 214, 74, 0.12)',
    borderColor: 'rgba(247, 214, 74, 0.3)',
    borderRadius: 8,
    borderWidth: 1,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  sectionSubtitle: {
    color: '#D6F6DE',
    fontSize: 13,
    lineHeight: 18,
  },
  sectionText: {
    flex: 1,
    gap: 3,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 25,
  },
  stepContent: {
    gap: 14,
  },
  summaryLabel: {
    color: '#8EF5AA',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  summaryRow: {
    borderColor: 'rgba(255,255,255,0.12)',
    borderTopWidth: 1,
    gap: 4,
    paddingTop: 10,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: '900',
    lineHeight: 36,
  },
  titleBlock: {
    flex: 1,
    gap: 4,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
});
