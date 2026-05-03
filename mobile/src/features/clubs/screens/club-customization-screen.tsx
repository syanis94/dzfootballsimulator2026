import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ArrowLeft, Flag, Save, Shield, Shirt } from 'lucide-react-native';
import { type ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import { getMyClub, updateMyClub, type UpdateClubInput } from '@/features/clubs/api/clubs-api';
import {
  awayKitOptions,
  crestOptions,
  homeKitOptions,
  type ClubChoice,
} from '@/features/clubs/data/club-options';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

const clubCustomizeBackground = require('../../../../assets/background.png');

export function ClubCustomizationScreen() {
  const layout = useViewportLayout();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<UpdateClubInput | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const clubQuery = useQuery({
    queryFn: getMyClub,
    queryKey: ['my-club'],
  });
  const club = clubQuery.data?.club ?? null;
  const mutation = useMutation({
    mutationFn: (input: UpdateClubInput) => updateMyClub(input),
    onSuccess: (result) => {
      queryClient.setQueryData(['my-club'], result);
      queryClient.invalidateQueries({ queryKey: ['my-club'] });
      router.back();
    },
  });

  useEffect(() => {
    if (!club || form) {
      return;
    }
    setForm({
      awayKitId: club.awayKitId,
      crestId: club.crestId,
      homeKitId: club.homeKitId,
      name: club.name,
      stadiumName: club.stadiumName,
      ultrasName: club.ultrasName,
    });
  }, [club, form]);

  const updateField = <Key extends keyof UpdateClubInput>(
    key: Key,
    value: UpdateClubInput[Key],
  ) => {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  };

  const submit = () => {
    if (!form) {
      return;
    }

    const error = validateForm(form);
    if (error) {
      setErrorMessage(error);
      return;
    }

    setErrorMessage(null);
    mutation.mutate(form, {
      onError: (error) => {
        setErrorMessage(error instanceof ApiError ? error.message : 'Modification du club impossible.');
      },
    });
  };

  return (
    <ImageBackground
      testID="club-customize-background"
      resizeMode="cover"
      source={clubCustomizeBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView style={styles.screen}>
        <View
          style={[
            styles.content,
            {
              maxWidth: layout.prefersTwoColumn ? 960 : layout.maxContentWidth,
              paddingHorizontal: layout.horizontalPadding,
              paddingVertical: layout.isLandscape ? 8 : 16,
            },
          ]}>
          <View style={styles.header}>
            <Pressable
              accessibilityLabel="Retour au club"
              accessibilityRole="button"
              onPress={() => router.back()}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressedSoft]}>
              <ArrowLeft color="#E8FFF0" size={20} strokeWidth={2.6} />
            </Pressable>
            <View style={styles.headerText}>
              <AppText style={styles.kicker}>Mon club</AppText>
              <AppText style={styles.title}>Personnaliser le club</AppText>
            </View>
          </View>

          <View style={styles.panel}>
            {clubQuery.isLoading || !form ? (
              <View style={styles.loading}>
                <ActivityIndicator color="#8DFF1A" />
              </View>
            ) : club ? (
              <>
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  style={styles.scroller}
                  contentContainerStyle={styles.scrollerContent}>
                  <SectionHeader
                    icon={<Shield color="#8DFF1A" size={18} />}
                    subtitle={`${club.city}, ${club.wilaya}`}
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

                  <SectionHeader
                    icon={<Flag color="#8DFF1A" size={18} />}
                    subtitle="Logo affiché sur les écrans du club."
                    title="Logo"
                  />
                  <ChoiceScroller testID="club-customize-crest-scroller">
                    {crestOptions.map((crest) => (
                      <CrestCard
                        key={crest.id}
                        choice={crest}
                        selected={form.crestId === crest.id}
                        onPress={() => updateField('crestId', crest.id)}
                      />
                    ))}
                  </ChoiceScroller>

                  <SectionHeader
                    icon={<Shirt color="#8DFF1A" size={18} />}
                    subtitle="Tenues domicile et extérieur."
                    title="Maillots"
                  />
                  <AppText style={styles.choiceLabel}>Domicile</AppText>
                  <ChoiceScroller testID="club-customize-home-kit-scroller">
                    {homeKitOptions.map((kit) => (
                      <KitCard
                        key={kit.id}
                        choice={kit}
                        selected={form.homeKitId === kit.id}
                        onPress={() => updateField('homeKitId', kit.id)}
                      />
                    ))}
                  </ChoiceScroller>

                  <AppText style={styles.choiceLabel}>Extérieur</AppText>
                  <ChoiceScroller testID="club-customize-away-kit-scroller">
                    {awayKitOptions.map((kit) => (
                      <KitCard
                        key={kit.id}
                        choice={kit}
                        selected={form.awayKitId === kit.id}
                        onPress={() => updateField('awayKitId', kit.id)}
                      />
                    ))}
                  </ChoiceScroller>

                  {errorMessage ? <AppText style={styles.errorText}>{errorMessage}</AppText> : null}
                </ScrollView>

                <Pressable
                  accessibilityLabel="Enregistrer les modifications"
                  accessibilityRole="button"
                  disabled={mutation.isPending}
                  onPress={submit}
                  style={({ pressed }) => [
                    styles.saveButton,
                    pressed && styles.pressed,
                    mutation.isPending && styles.disabled,
                  ]}>
                  <AppText style={styles.saveButtonText}>
                    {mutation.isPending ? 'Enregistrement...' : 'Enregistrer les modifications'}
                  </AppText>
                  <Save color="#FFFFFF" size={18} strokeWidth={2.6} />
                </Pressable>
              </>
            ) : (
              <View style={styles.loading}>
                <AppText style={styles.errorText}>Club introuvable.</AppText>
              </View>
            )}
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

function ChoiceScroller({ children, testID }: { children: ReactNode; testID: string }) {
  return (
    <ScrollView
      testID={testID}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.horizontalScroller}
      contentContainerStyle={styles.horizontalList}>
      {children}
    </ScrollView>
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
      accessibilityLabel={choice.name}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choiceCard,
        selected && styles.choiceCardSelected,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.crestPreview, { backgroundColor: choice.primary, borderColor: choice.accent }]}>
        <Shield color={choice.accent} size={24} strokeWidth={2.4} />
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
  return (
    <Pressable
      accessibilityLabel={choice.name}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choiceCard,
        selected && styles.choiceCardSelected,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.kitPreview, { backgroundColor: choice.primary }]}>
        <View style={[styles.kitStripe, { backgroundColor: choice.accent }]} />
      </View>
      <AppText numberOfLines={2} style={styles.choiceCardText}>{choice.name}</AppText>
    </Pressable>
  );
}

function validateForm(form: UpdateClubInput) {
  if (form.name.trim().length < 2) return 'Entre un nom de club valide.';
  if (form.stadiumName.trim().length < 2) return 'Entre un nom de stade valide.';
  if (form.ultrasName.trim().length < 2) return 'Entre un nom des ultras valide.';
  if (!form.crestId) return 'Choisis un logo.';
  if (!form.homeKitId || !form.awayKitId) return 'Choisis un maillot domicile et un maillot extérieur.';
  return null;
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,10,20,0.32)',
  },
  background: {
    flex: 1,
  },
  choiceCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(7,18,31,0.72)',
    borderColor: 'rgba(88,124,166,0.72)',
    borderRadius: 8,
    borderWidth: 1.5,
    gap: 5,
    padding: 7,
    width: 104,
  },
  choiceCardSelected: {
    backgroundColor: 'rgba(101,209,58,0.14)',
    borderColor: '#8DFF1A',
  },
  choiceCardText: {
    color: '#F7FAFF',
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 14,
    textAlign: 'center',
  },
  choiceLabel: {
    color: '#F4F8FF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  content: {
    alignSelf: 'center',
    flex: 1,
    gap: 10,
    justifyContent: 'center',
    width: '100%',
  },
  crestPreview: {
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 2,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  disabled: {
    opacity: 0.72,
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
    flexDirection: 'row',
    gap: 10,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  horizontalList: {
    flexDirection: 'row',
    gap: 6,
    paddingRight: 4,
  },
  horizontalScroller: {
    flexGrow: 0,
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(6,18,30,0.74)',
    borderColor: 'rgba(232,255,240,0.32)',
    borderRadius: 8,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  input: {
    color: '#F8FBFF',
    flex: 1,
    fontSize: 13,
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
  kicker: {
    color: '#8DFF1A',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0,
    textTransform: 'uppercase',
  },
  kitPreview: {
    borderColor: 'rgba(255,255,255,0.38)',
    borderRadius: 8,
    borderWidth: 1,
    height: 46,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 46,
  },
  kitStripe: {
    height: 14,
    width: '100%',
  },
  loading: {
    alignItems: 'center',
    minHeight: 180,
    justifyContent: 'center',
  },
  panel: {
    backgroundColor: 'rgba(6,18,30,0.9)',
    borderColor: 'rgba(118,159,205,0.48)',
    borderRadius: 8,
    borderWidth: 1.5,
    flexShrink: 1,
    gap: 8,
    maxHeight: '88%',
    padding: 10,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  pressedSoft: {
    opacity: 0.72,
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#64C934',
    borderColor: '#99E36B',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 42,
    shadowColor: '#58CF30',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.34,
    shadowRadius: 10,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 18,
    textTransform: 'uppercase',
  },
  screen: {
    flex: 1,
  },
  scroller: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollerContent: {
    gap: 8,
    paddingBottom: 4,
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
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 15,
  },
  sectionText: {
    flex: 1,
    gap: 3,
  },
  sectionTitle: {
    color: '#F7FAFF',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 20,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 26,
  },
});
