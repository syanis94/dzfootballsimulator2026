import { useQuery } from '@tanstack/react-query';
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
import { type ReactNode, useMemo, useState } from 'react';
import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { authTokenStorage } from '@/core/storage/auth-token-storage';
import {
  createClub,
  getClubSetupCatalog,
  type ClubSetupWilaya,
  type CreateClubInput,
} from '@/features/clubs/api/clubs-api';
import {
  awayKitOptions,
  crestOptions,
  homeKitOptions,
  type ClubChoice,
} from '@/features/clubs/data/club-options';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

const TOTAL_STEPS = 6;
const clubCreateBackground = require('../../../../assets/background.png');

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
  const catalogQuery = useQuery({
    queryFn: getClubSetupCatalog,
    queryKey: ['club-setup-catalog'],
    staleTime: 1000 * 60 * 10,
  });
  const wilayas = catalogQuery.data?.wilayas ?? [];
  const crestChoices = catalogQuery.data?.crests.length ? catalogQuery.data.crests : crestOptions;
  const homeKitChoices = catalogQuery.data?.homeKits.length ? catalogQuery.data.homeKits : homeKitOptions;
  const awayKitChoices = catalogQuery.data?.awayKits.length ? catalogQuery.data.awayKits : awayKitOptions;

  const selectedWilaya = useMemo(
    () => wilayas.find((wilaya) => wilaya.name === form.wilaya),
    [form.wilaya, wilayas],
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
      router.replace('/club/interview');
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
    <ImageBackground
      testID="club-create-background"
      resizeMode="cover"
      source={clubCreateBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView style={styles.screen}>
        <View
          testID="club-create-fixed-layout"
          style={[
            styles.content,
            {
              maxWidth: layout.prefersTwoColumn ? 940 : layout.maxContentWidth,
              paddingHorizontal: layout.horizontalPadding,
              paddingVertical: layout.isLandscape ? 6 : 16,
            },
          ]}>
          <Pressable
            accessibilityLabel="Se déconnecter"
            accessibilityRole="button"
            onPress={logout}
            style={({ pressed }) => [styles.logoutButton, pressed && styles.pressedSoft]}>
            <LogOut color="#FFB4B4" size={18} strokeWidth={2.4} />
          </Pressable>

          <View style={[styles.mainLayout, layout.prefersTwoColumn && styles.mainLayoutLandscape]}>
            <View style={[styles.header, layout.prefersTwoColumn && styles.headerLandscape]}>
              <Shield color="#8DFF1A" size={34} strokeWidth={2.4} />
              <AppText style={styles.kicker}>Nouveau club</AppText>
              <AppText style={styles.title}>Création du club</AppText>
              <AppText style={styles.subtitle}>
                Choisis ton identité, ta wilaya et tes couleurs de départ.
              </AppText>
            </View>

            <View
              testID="club-create-panel"
              style={[styles.panel, layout.prefersTwoColumn && styles.panelLandscape]}>
              <View style={styles.panelHeader}>
                <AppText style={styles.panelTitle}>Étape {step + 1} sur {TOTAL_STEPS}</AppText>
                <View style={styles.panelAccent} />
              </View>

              <View style={styles.progressTrack}>
                {Array.from({ length: TOTAL_STEPS }).map((_, index) => (
                  <View
                    key={index}
                    style={[styles.progressDot, index <= step ? styles.progressDotActive : null]}
                  />
                ))}
              </View>

              <ScrollView
                testID="club-create-step-scroll"
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                style={styles.stepScroller}
                contentContainerStyle={styles.stepScrollerContent}>
                {step === 0 && (
                  <View style={styles.stepContent}>
                    <SectionHeader
                      icon={<Shield color="#8DFF1A" size={18} />}
                      subtitle="Pose les bases de ton club avant le premier match."
                      title="Identité"
                    />
                    <Field
                      label="Nom du club"
                      onChangeText={(value) => updateField('name', value)}
                      placeholder="JS Akbou"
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
                      icon={<MapPin color="#8DFF1A" size={18} />}
                      subtitle="Choisis la wilaya puis la ville récupérées depuis la base de jeu."
                      title="Wilaya et ville"
                    />

                    <AppText style={styles.choiceLabel}>Wilaya</AppText>
                    {catalogQuery.isLoading && (
                      <AppText style={styles.mutedText}>Chargement des wilayas...</AppText>
                    )}
                    {catalogQuery.isError && (
                      <AppText style={styles.errorText}>Impossible de charger les wilayas.</AppText>
                    )}
                    {!catalogQuery.isLoading && !catalogQuery.isError && wilayas.length === 0 && (
                      <AppText style={styles.mutedText}>Aucune wilaya trouvée.</AppText>
                    )}
                    {wilayas.length > 0 && (
                      <ScrollView
                        testID="club-create-wilaya-scroller"
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.horizontalScroller}
                        contentContainerStyle={styles.horizontalList}>
                        {wilayas.map((wilaya) => (
                          <WilayaButton
                            key={wilaya.code}
                            selected={form.wilaya === wilaya.name}
                            wilaya={wilaya}
                            onPress={() =>
                              setForm((current) => ({ ...current, wilaya: wilaya.name, city: '' }))
                            }
                          />
                        ))}
                      </ScrollView>
                    )}

                    <AppText style={styles.choiceLabel}>Ville</AppText>
                    {selectedWilaya ? (
                      <ScrollView
                        testID="club-create-city-scroller"
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.horizontalScroller}
                        contentContainerStyle={styles.horizontalList}>
                        {selectedWilaya.cities.map((city) => (
                          <Chip
                            key={city}
                            label={city}
                            selected={form.city === city}
                            onPress={() => updateField('city', city)}
                          />
                        ))}
                      </ScrollView>
                    ) : (
                      <AppText style={styles.mutedText}>Choisis une wilaya pour voir ses villes.</AppText>
                    )}
                  </View>
                )}

                {step === 2 && (
                  <View style={styles.stepContent}>
                    <SectionHeader
                      icon={<Flag color="#8DFF1A" size={18} />}
                      subtitle="Sélectionne un écusson provisoire."
                      title="Écusson"
                    />
                    <ScrollView
                      testID="club-create-crest-scroller"
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.horizontalScroller}
                      contentContainerStyle={styles.horizontalList}>
                      {crestChoices.map((crest) => (
                        <CrestCard
                          key={crest.id}
                          choice={crest}
                          selected={form.crestId === crest.id}
                          onPress={() => updateField('crestId', crest.id)}
                        />
                      ))}
                    </ScrollView>
                  </View>
                )}

                {step === 3 && (
                  <View style={styles.stepContent}>
                    <SectionHeader
                      icon={<Shirt color="#8DFF1A" size={18} />}
                      subtitle="Choisis d'abord la tenue utilisée à domicile."
                      title="Maillot domicile"
                    />
                    <AppText style={styles.choiceLabel}>Domicile</AppText>
                    <ScrollView
                      testID="club-create-home-kit-scroller"
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.horizontalScroller}
                      contentContainerStyle={styles.horizontalList}>
                      {homeKitChoices.map((kit) => (
                        <KitCard
                          key={kit.id}
                          choice={kit}
                          selected={form.homeKitId === kit.id}
                          onPress={() => updateField('homeKitId', kit.id)}
                        />
                      ))}
                    </ScrollView>
                  </View>
                )}

                {step === 4 && (
                  <View style={styles.stepContent}>
                    <SectionHeader
                      icon={<Shirt color="#8DFF1A" size={18} />}
                      subtitle="Choisis maintenant la tenue extérieure."
                      title="Maillot extérieur"
                    />
                    <AppText style={styles.choiceLabel}>Extérieur</AppText>
                    <ScrollView
                      testID="club-create-away-kit-scroller"
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.horizontalScroller}
                      contentContainerStyle={styles.horizontalList}>
                      {awayKitChoices.map((kit) => (
                        <KitCard
                          key={kit.id}
                          choice={kit}
                          selected={form.awayKitId === kit.id}
                          onPress={() => updateField('awayKitId', kit.id)}
                        />
                      ))}
                    </ScrollView>
                  </View>
                )}

                {step === 5 && (
                  <View style={styles.stepContent}>
                    <SectionHeader
                      icon={<Check color="#8DFF1A" size={18} />}
                      subtitle="Dernière vérification avant d’entrer dans le jeu."
                      title="Validation"
                    />
                    <View style={styles.optionScrollerContent}>
                      <SummaryRow label="Club" value={form.name} />
                      <SummaryRow label="Stade" value={form.stadiumName} />
                      <SummaryRow label="Ultras" value={form.ultrasName} />
                      <SummaryRow label="Localisation" value={`${form.city}, ${form.wilaya}`} />
                      <SummaryRow
                        label="Division"
                        value={selectedWilaya?.division?.name ?? 'Ligue Wilaya'}
                      />
                      <SummaryRow label="Écusson" value={findChoiceName(crestChoices, form.crestId)} />
                      <SummaryRow label="Domicile" value={findChoiceName(homeKitChoices, form.homeKitId)} />
                      <SummaryRow label="Extérieur" value={findChoiceName(awayKitChoices, form.awayKitId)} />
                    </View>
                  </View>
                )}

                {errorMessage && <AppText style={styles.errorText}>{errorMessage}</AppText>}
              </ScrollView>

              <View testID="club-create-actions" style={styles.actions}>
                {step > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Étape précédente"
                    onPress={previousStep}
                    style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressedSoft]}>
                    <ChevronLeft color="#E8FFF0" size={19} strokeWidth={2.4} />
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
                    <Check color="#FFFFFF" size={19} strokeWidth={2.5} />
                  ) : (
                    <ChevronRight color="#FFFFFF" size={20} strokeWidth={2.7} />
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function SectionHeader({
  icon,
  subtitle,
  title,
}: {
  icon: ReactNode;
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
      <View testID={`club-create-field-${label}`} style={styles.inputShell}>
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

function WilayaButton({
  onPress,
  selected,
  wilaya,
}: {
  onPress: () => void;
  selected: boolean;
  wilaya: ClubSetupWilaya;
}) {
  return (
    <Pressable
      accessibilityLabel={wilaya.name}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.wilayaButton,
        selected && styles.wilayaButtonSelected,
        pressed && styles.pressedSoft,
      ]}>
      <View style={styles.wilayaTextBlock}>
        <AppText
          numberOfLines={1}
          style={[styles.wilayaName, selected && styles.wilayaNameSelected]}>
          {wilaya.name}
        </AppText>
        <AppText
          numberOfLines={2}
          style={[styles.wilayaDivision, selected && styles.wilayaDivisionSelected]}>
          {wilaya.division?.name ?? 'Ligue Wilaya'}
        </AppText>
      </View>
      <AppText style={[styles.wilayaCode, selected && styles.wilayaCodeSelected]}>
        {wilaya.code}
      </AppText>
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
  const previewUrl = getChoicePreviewUrl(choice);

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
      <View style={styles.crestPreview}>
        {previewUrl ? (
          <Image
            resizeMode="contain"
            source={{ uri: previewUrl }}
            style={styles.crestImage}
            testID={`club-choice-image-${choice.id}`}
          />
        ) : (
          <Shield color={choice.accent} size={22} strokeWidth={2.4} />
        )}
      </View>
      <AppText numberOfLines={2} style={styles.choiceCardText}>{choice.name}</AppText>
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
  const previewUrl = getChoicePreviewUrl(choice);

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
      <View style={styles.kitPreview}>
        {previewUrl ? (
          <Image
            resizeMode="contain"
            source={{ uri: previewUrl }}
            style={styles.kitImage}
            testID={`club-choice-image-${choice.id}`}
          />
        ) : (
          <View style={[styles.kitStripe, { backgroundColor: choice.accent }]} />
        )}
      </View>
      <AppText numberOfLines={2} style={styles.choiceCardText}>{choice.name}</AppText>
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
  if (step === 3 && !form.homeKitId) {
    return 'Choisis un maillot domicile.';
  }
  if (step === 4 && !form.awayKitId) {
    return 'Choisis un maillot extérieur.';
  }
  if (step === 5) {
    const everyValueFilled = Object.values(form).every((value) => value.trim().length > 0);
    if (!everyValueFilled) return 'Complète toutes les étapes avant de valider.';
  }
  return null;
}

function findChoiceName(choices: ClubChoice[], id: string) {
  return choices.find((choice) => choice.id === id)?.name ?? 'Non choisi';
}

function getChoicePreviewUrl(choice: ClubChoice) {
  return choice.thumbnailUrl ?? choice.url ?? null;
}

const styles = StyleSheet.create({
  actions: {
    flexShrink: 0,
    flexDirection: 'row',
    gap: 8,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,10,20,0.32)',
  },
  background: {
    flex: 1,
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choiceCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(7,18,31,0.72)',
    borderColor: 'rgba(88,124,166,0.72)',
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 4,
    padding: 6,
    width: 96,
  },
  choiceCardSelected: {
    borderColor: '#8DFF1A',
    backgroundColor: 'rgba(101,209,58,0.14)',
  },
  choiceCardText: {
    color: '#F7FAFF',
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
    textAlign: 'center',
  },
  choiceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choiceLabel: {
    color: '#F4F8FF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  chip: {
    alignItems: 'center',
    backgroundColor: 'rgba(7,18,31,0.72)',
    borderColor: 'rgba(88,124,166,0.86)',
    borderRadius: 8,
    borderWidth: 1.5,
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipSelected: {
    backgroundColor: '#64C934',
    borderColor: '#99E36B',
  },
  chipText: {
    color: '#EAF3FF',
    fontSize: 11,
    fontWeight: '800',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  content: {
    alignItems: 'stretch',
    alignSelf: 'center',
    flex: 1,
    gap: 8,
    justifyContent: 'center',
    width: '100%',
  },
  crestPreview: {
    alignItems: 'center',
    backgroundColor: 'rgba(232,244,255,0.08)',
    borderRadius: 8,
    borderColor: 'rgba(232,244,255,0.16)',
    borderWidth: 1,
    height: 54,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 54,
  },
  crestImage: {
    height: 50,
    width: 50,
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
  },
  fieldBlock: {
    gap: 4,
  },
  header: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  headerLandscape: {
    alignItems: 'flex-start',
    maxWidth: 270,
  },
  input: {
    color: '#F8FBFF',
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    minHeight: 34,
    paddingVertical: 0,
  },
  inputShell: {
    alignItems: 'center',
    backgroundColor: 'rgba(7,18,31,0.72)',
    borderColor: 'rgba(88,124,166,0.9)',
    borderRadius: 8,
    borderWidth: 1.5,
    flexDirection: 'row',
    minHeight: 36,
    paddingHorizontal: 10,
  },
  horizontalList: {
    flexDirection: 'row',
    gap: 6,
    paddingRight: 4,
  },
  horizontalScroller: {
    flexGrow: 0,
  },
  kicker: {
    color: '#8DFF1A',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  kitPreview: {
    alignItems: 'center',
    backgroundColor: 'rgba(232,244,255,0.08)',
    borderColor: 'rgba(255,255,255,0.38)',
    borderRadius: 8,
    borderWidth: 1,
    height: 58,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 58,
  },
  kitImage: {
    height: 56,
    width: 56,
  },
  kitStripe: {
    height: 14,
    width: '100%',
  },
  logoutButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(6,18,30,0.74)',
    borderColor: 'rgba(255,180,180,0.36)',
    borderRadius: 8,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  mainLayout: {
    flexShrink: 1,
    gap: 10,
  },
  mainLayoutLandscape: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  mutedText: {
    color: 'rgba(232,244,255,0.72)',
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
  },
  optionScrollerContent: {
    gap: 8,
  },
  panel: {
    backgroundColor: 'rgba(6,18,30,0.9)',
    borderColor: 'rgba(118,159,205,0.48)',
    borderRadius: 8,
    borderWidth: 1.5,
    flexShrink: 1,
    gap: 8,
    maxHeight: '100%',
    padding: 10,
  },
  panelAccent: {
    backgroundColor: '#65D13A',
    borderRadius: 999,
    height: 2,
    width: 56,
  },
  panelHeader: {
    alignItems: 'center',
    gap: 4,
  },
  panelLandscape: {
    flex: 1,
    maxWidth: 440,
    minWidth: 320,
  },
  panelTitle: {
    color: '#F7FAFF',
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 21,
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
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 40,
    shadowColor: '#58CF30',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.34,
    shadowRadius: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 18,
    textTransform: 'uppercase',
  },
  progressDot: {
    backgroundColor: 'rgba(232,244,255,0.18)',
    borderRadius: 999,
    flex: 1,
    height: 4,
  },
  progressDotActive: {
    backgroundColor: '#65D13A',
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  screen: {
    flex: 1,
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: 'rgba(232,255,240,0.32)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 10,
  },
  secondaryButtonText: {
    color: '#E8FFF0',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  sectionIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(101,209,58,0.13)',
    borderColor: 'rgba(141,255,26,0.38)',
    borderRadius: 8,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  sectionSubtitle: {
    color: 'rgba(232,244,255,0.78)',
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 15,
  },
  sectionText: {
    flex: 1,
    gap: 3,
  },
  sectionTitle: {
    color: '#F7FAFF',
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 18,
  },
  stepContent: {
    gap: 8,
  },
  stepScroller: {
    flexGrow: 0,
    flexShrink: 1,
  },
  stepScrollerContent: {
    gap: 8,
    paddingBottom: 2,
  },
  summaryLabel: {
    color: '#8DFF1A',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  summaryRow: {
    borderColor: 'rgba(255,255,255,0.12)',
    borderTopWidth: 1,
    gap: 3,
    paddingTop: 8,
  },
  summaryValue: {
    color: '#F7FAFF',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 22,
    textAlign: 'center',
  },
  subtitle: {
    color: '#D6F6DE',
    fontSize: 11,
    lineHeight: 15,
    maxWidth: 250,
    textAlign: 'center',
  },
  wilayaButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(7,18,31,0.72)',
    borderColor: 'rgba(88,124,166,0.86)',
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 4,
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: 10,
    paddingVertical: 6,
    width: 156,
  },
  wilayaButtonSelected: {
    backgroundColor: 'rgba(101,209,58,0.16)',
    borderColor: '#99E36B',
  },
  wilayaCode: {
    color: 'rgba(232,244,255,0.58)',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 13,
  },
  wilayaCodeSelected: {
    color: '#8DFF1A',
  },
  wilayaDivision: {
    color: 'rgba(232,244,255,0.68)',
    fontSize: 9,
    fontWeight: '700',
    lineHeight: 12,
    textAlign: 'center',
  },
  wilayaDivisionSelected: {
    color: 'rgba(244,255,238,0.86)',
  },
  wilayaName: {
    color: '#F7FAFF',
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 15,
    textAlign: 'center',
  },
  wilayaNameSelected: {
    color: '#FFFFFF',
  },
  wilayaTextBlock: {
    alignItems: 'center',
    gap: 2,
  },
});
