import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Home,
  type LucideIcon,
  Minus,
  Plus,
  Save,
  Sparkles,
  TrendingUp,
  WalletCards,
  Wrench,
} from 'lucide-react-native';
import { ActivityIndicator, Alert, ImageBackground, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMyClub, type Club } from '@/features/clubs/api/clubs-api';
import {
  claimGeneratedBoost,
  getMyClubFacilities,
  type FacilitiesOffice,
  type FacilityBoostType,
  type FacilityType,
  upgradeClubFacility,
} from '@/features/facilities/api/facilities-api';
import {
  getMyClubFinance,
  type FinanceOffice,
  type FinanceTicketSettings,
  updateFinanceTicketSettings,
} from '@/features/finances/api/finances-api';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');
const FACILITY_MAX_LEVEL = 20;
const BOOST_PENDING_CAP = 10;
const BOOST_DAILY_CAP = 12;
const CONDITION_RECOVERY_POINTS = 30;
const CONDITION_RECOVERY_BASE_INTERVAL_HOURS = 5;
const CONDITION_RECOVERY_MIN_INTERVAL_HOURS = 2;

const facilityUpgradeDefinitions: Record<FacilityType, { baseUpgradeCostMinor: number; effectLabel: (level: number) => string; upgradeGrowth: number }> = {
  ACADEMY: {
    baseUpgradeCostMinor: 120_000,
    effectLabel: (level) => `Jeunes +${level * 2}% · potentiel +${Math.ceil(level / 3)}`,
    upgradeGrowth: 1.4,
  },
  INFIRMARY: {
    baseUpgradeCostMinor: 110_000,
    effectLabel: (level) => `Récupération ${CONDITION_RECOVERY_POINTS}% / ${formatHours(calculateConditionRecoveryIntervalHours(level))}h · risque blessure -${level * 2}%`,
    upgradeGrowth: 1.42,
  },
  STADIUM: {
    baseUpgradeCostMinor: 180_000,
    effectLabel: (level) => `${formatNumber(calculateStadiumCapacityByLevel(level))} places · entretien ${formatNumber(calculateStadiumMaintenanceByLevel(level))} DZD`,
    upgradeGrowth: 1.55,
  },
  TRAINING_CENTER: {
    baseUpgradeCostMinor: 150_000,
    effectLabel: (level) => `Progression +${level * 2}% · forme +${Math.ceil(level / 2)}`,
    upgradeGrowth: 1.48,
  },
};

type InstallationId = 'academy' | 'infirmary' | 'stadium' | 'training';
type FacilityView = FacilitiesOffice['facilities'][number];
type FacilityBoostBalance = FacilitiesOffice['boostBalances'][number];
type ClubEconomySummary = Club['economySummary'];
type TicketPriceKey = keyof FinanceTicketSettings;

type DetailMetric = {
  id: string;
  label: string;
  progress: number;
  value: string;
};

type BoostGenerator = {
  balance: FacilityBoostBalance | undefined;
  label: string;
  type: FacilityBoostType;
};

type InstallationConfig = {
  accent: string;
  facilityType: FacilityType;
  icon: LucideIcon;
  id: InstallationId;
  subtitle: string;
  title: string;
};

const installationConfigById: Record<InstallationId, InstallationConfig> = {
  academy: {
    accent: '#63D6FF',
    facilityType: 'ACADEMY',
    icon: GraduationCap,
    id: 'academy',
    subtitle: 'Centre de progression des jeunes et boost moral.',
    title: 'Centre de formation',
  },
  infirmary: {
    accent: '#51F0A7',
    facilityType: 'INFIRMARY',
    icon: HeartPulse,
    id: 'infirmary',
    subtitle: 'Soins, récupération et fatigue des joueurs.',
    title: 'Infirmerie',
  },
  stadium: {
    accent: '#99E600',
    facilityType: 'STADIUM',
    icon: Home,
    id: 'stadium',
    subtitle: 'Capacité, billetterie et revenus de match.',
    title: 'Stade',
  },
  training: {
    accent: '#F9C840',
    facilityType: 'TRAINING_CENTER',
    icon: Dumbbell,
    id: 'training',
    subtitle: 'Qualité des séances, attributs et récupération.',
    title: "Centre d'entraînement",
  },
};

export function ClubInstallationDetailScreen() {
  const scale = useGameScale();
  const params = useLocalSearchParams<{ installationId?: InstallationId }>();
  const queryClient = useQueryClient();
  const installationId = normalizeInstallationId(params.installationId);
  const config = installationConfigById[installationId];
  const { data: clubData, isLoading: isClubLoading } = useQuery({
    queryFn: getMyClub,
    queryKey: ['my-club'],
  });
  const { data: facilitiesData, isLoading: isFacilitiesLoading } = useQuery({
    queryFn: getMyClubFacilities,
    queryKey: ['my-club-facilities'],
  });
  const { data: financeData, isLoading: isFinanceLoading } = useQuery({
    enabled: config.id === 'stadium',
    queryFn: getMyClubFinance,
    queryKey: ['my-club-finance'],
  });
  const upgradeMutation = useMutation({
    mutationFn: upgradeClubFacility,
    onSuccess: (response) => {
      queryClient.setQueryData(['my-club-facilities'], response);
    },
  });
  const claimBoostMutation = useMutation({
    mutationFn: claimGeneratedBoost,
    onSuccess: (response) => {
      queryClient.setQueryData(['my-club-facilities'], response);
    },
  });
  const updateTicketsMutation = useMutation({
    mutationFn: updateFinanceTicketSettings,
    onSuccess: (response) => {
      queryClient.setQueryData(['my-club-finance'], response);
      setTicketDraftOverride(null);
    },
  });
  const facilitiesOffice = facilitiesData?.facilities;
  const financeOffice = financeData?.finance;
  const [ticketDraftOverride, setTicketDraftOverride] = useState<FinanceTicketSettings | null>(null);
  const facility = findFacility(facilitiesOffice, config.facilityType) ?? buildFallbackFacility(config);
  const economy = clubData?.club?.economySummary;
  const metrics = buildDetailMetrics(config.id, facility, economy, financeOffice, facilitiesOffice?.boostBalances ?? []);
  const generators = buildBoostGenerators(config.id, facilitiesOffice?.boostBalances ?? []);
  const budgetMinor = facilitiesOffice?.budgetMinor ?? economy?.budgetMinor ?? clubData?.club?.budgetMinor ?? 0;
  const ticketDraft = ticketDraftOverride ?? financeOffice?.ticketSettings ?? null;
  const isLoading = isClubLoading || isFacilitiesLoading || (config.id === 'stadium' && isFinanceLoading);

  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={['top','left','right']} style={styles.screen}>
        <View style={[styles.content, { gap: scale.s(8), paddingHorizontal: scale.sx(42), paddingTop: scale.sy(8) }]}>
          <DetailHeader config={config} facility={facility} scale={scale} />

          {isLoading ? (
            <View style={styles.loadingPanel}>
              <ActivityIndicator color={config.accent} />
            </View>
          ) : (
            <View style={[styles.detailGrid, { gap: scale.s(9) }]}>
              <View style={[styles.leftColumn, { gap: scale.s(9) }]}>
                <HeroPanel config={config} facility={facility} scale={scale} />
                <UpgradePanel
                  config={config}
                  disabled={!canStartFacilityUpgrade(facility, budgetMinor) || upgradeMutation.isPending}
                  facility={facility}
                  budgetMinor={budgetMinor}
                  onUpgrade={() =>
                    confirmFacilityUpgrade({
                      budgetMinor,
                      config,
                      economy,
                      facility,
                      onConfirm: () => upgradeMutation.mutate(config.facilityType),
                    })
                  }
                  scale={scale}
                />
              </View>

              <ScrollView
                contentContainerStyle={[styles.rightScrollContent, { gap: scale.s(9), paddingBottom: scale.s(16) }]}
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                style={styles.rightColumn}
                testID="installation-detail-right-scroll">
                <View
                  testID="installation-detail-metrics-panel"
                  style={[styles.metricsPanel, { gap: scale.s(6), padding: scale.s(8) }]}>
                  <View style={styles.panelTitleRow}>
                    <TrendingUp color={config.accent} size={scale.s(15)} strokeWidth={2.7} />
                    <AppText style={[styles.panelTitle, { fontSize: scale.fs(12), lineHeight: scale.fs(15) }]}>
                      {"Graphes de l'installation"}
                    </AppText>
                  </View>
                  <View testID="installation-detail-metrics-list" style={[styles.metricsList, { gap: scale.s(5) }]}>
                    {metrics.map((metric) => (
                      <MetricRow accent={config.accent} key={metric.id} metric={metric} scale={scale} />
                    ))}
                  </View>
                </View>

                {config.id === 'stadium' && ticketDraft && financeOffice ? (
                  <StadiumTicketPanel
                    accent={config.accent}
                    activeCupTicket={financeOffice.activeCupTicket}
                    disabled={updateTicketsMutation.isPending}
                    draft={ticketDraft}
                    onChange={setTicketDraftOverride}
                    onSave={() => updateTicketsMutation.mutate(ticketDraft)}
                    scale={scale}
                  />
                ) : null}

                {config.id === 'stadium' ? (
                  <StadiumInvestmentPanel
                    accent={config.accent}
                    budgetMinor={budgetMinor}
                    economy={economy}
                    facility={facility}
                    scale={scale}
                  />
                ) : (
                  <DevelopmentPanel config={config} facility={facility} scale={scale} />
                )}

                {generators.length > 0 ? (
                  <View style={[styles.generatorsPanel, { gap: scale.s(7), padding: scale.s(9) }]}>
                    <View style={styles.panelTitleRow}>
                      <Sparkles color={config.accent} size={scale.s(15)} strokeWidth={2.7} />
                      <AppText style={[styles.panelTitle, { fontSize: scale.fs(12), lineHeight: scale.fs(15) }]}>
                        Production quotidienne
                      </AppText>
                    </View>
                    <View style={[styles.generatorGrid, { gap: scale.s(7) }]}>
                      {generators.map((generator) => (
                        <BoostGeneratorCard
                          accent={config.accent}
                          disabled={claimBoostMutation.isPending || !generator.balance || generator.balance.pending <= 0}
                          generator={generator}
                          key={generator.type}
                          onClaim={() => claimBoostMutation.mutate(generator.type)}
                          scale={scale}
                        />
                      ))}
                    </View>
                  </View>
                ) : null}
              </ScrollView>
            </View>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function DetailHeader({
  config,
  facility,
  scale,
}: {
  config: InstallationConfig;
  facility: FacilityView;
  scale: GameScale;
}) {
  const Icon = config.icon;

  return (
    <View style={[styles.header, { minHeight: scale.s(56), padding: scale.s(7) }]}>
      <Pressable
        accessibilityLabel="Retour installations"
        accessibilityRole="button"
        onPress={() => router.back()}
        style={({ pressed }) => [
          styles.backButton,
          { height: scale.s(34), width: scale.s(34) },
          pressed && styles.pressedSoft,
        ]}>
        <ArrowLeft color="#EAF3FF" size={scale.s(17)} strokeWidth={2.8} />
      </Pressable>
      <View style={[styles.headerIcon, { borderColor: config.accent, height: scale.s(38), width: scale.s(38) }]}>
        <Icon color={config.accent} size={scale.s(21)} strokeWidth={2.8} />
      </View>
      <View style={styles.headerText}>
        <AppText numberOfLines={1} style={[styles.eyebrow, { color: config.accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          Installation en cours
        </AppText>
        <AppText numberOfLines={1} style={[styles.title, { fontSize: scale.fs(20), lineHeight: scale.fs(23) }]}>
          {config.title}
        </AppText>
        <AppText numberOfLines={1} style={[styles.subtitle, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          {config.subtitle}
        </AppText>
      </View>
      <View style={[styles.levelBadge, { borderColor: config.accent }]}>
        <AppText style={[styles.levelValue, { color: config.accent, fontSize: scale.fs(13), lineHeight: scale.fs(16) }]}>
          Niv. {facility.level}
        </AppText>
        <AppText style={[styles.levelLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>sur {getFacilityMaxLevel(facility)}</AppText>
      </View>
    </View>
  );
}

function HeroPanel({
  config,
  facility,
  scale,
}: {
  config: InstallationConfig;
  facility: FacilityView;
  scale: GameScale;
}) {
  return (
    <View style={[styles.heroPanel, { gap: scale.s(8), minHeight: scale.s(132), padding: scale.s(12) }]}>
      <View style={styles.heroTopRow}>
        <View style={styles.heroTitleBlock}>
          <AppText style={[styles.heroLabel, { color: config.accent, fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
            État actuel
          </AppText>
          <AppText numberOfLines={2} style={[styles.heroTitle, { fontSize: scale.fs(18), lineHeight: scale.fs(22) }]}>
            {facility.effectLabel}
          </AppText>
        </View>
        <View style={[styles.progressRing, { borderColor: config.accent, height: scale.s(58), width: scale.s(58) }]}>
          <AppText style={[styles.progressRingValue, { color: config.accent, fontSize: scale.fs(15), lineHeight: scale.fs(18) }]}>
            {calculateLevelProgress(facility)}%
          </AppText>
          <AppText style={[styles.progressRingLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>global</AppText>
        </View>
      </View>
      <AppText numberOfLines={2} style={[styles.heroDescription, { fontSize: scale.fs(9), lineHeight: scale.fs(12) }]}>
        {facility.description}
      </AppText>
      <View style={styles.nextEffectBox}>
        <AppText style={[styles.nextEffectLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>Prochain niveau</AppText>
        <AppText numberOfLines={2} style={[styles.nextEffectValue, { fontSize: scale.fs(10), lineHeight: scale.fs(13) }]}>
          {getNextEffectLabel(facility) ?? 'Niveau maximum atteint'}
        </AppText>
      </View>
    </View>
  );
}

function UpgradePanel({
  budgetMinor,
  config,
  disabled,
  facility,
  onUpgrade,
  scale,
}: {
  budgetMinor: number;
  config: InstallationConfig;
  disabled: boolean;
  facility: FacilityView;
  onUpgrade: () => void;
  scale: GameScale;
}) {
  const upgradeCost = getFacilityUpgradeCostMinor(facility);
  const missingBudget = calculateMissingBudget(upgradeCost ?? 0, budgetMinor);
  const durationDays = estimateUpgradeDurationDays(facility);
  const isAtMax = isFacilityAtMaxLevel(facility);

  return (
    <View style={[styles.upgradePanel, { gap: scale.s(8), padding: scale.s(10) }]}>
      <View style={styles.panelTitleRow}>
        <Wrench color={config.accent} size={scale.s(15)} strokeWidth={2.7} />
        <AppText style={[styles.panelTitle, { fontSize: scale.fs(12), lineHeight: scale.fs(15) }]}>Amélioration</AppText>
      </View>
      <View style={styles.upgradeInfoRow}>
        <InfoTile
          accent={config.accent}
          icon={WalletCards}
          label="Coût amélioration"
          scale={scale}
          value={isAtMax ? 'Niveau max' : upgradeCost !== null ? formatCompactMoney(upgradeCost, 1) : 'Coût à calculer'}
        />
        <InfoTile
          accent={config.accent}
          icon={TrendingUp}
          label="Durée travaux"
          scale={scale}
          value={durationDays > 0 ? `${durationDays} jours` : 'Aucun chantier'}
        />
        <InfoTile
          accent={config.accent}
          icon={WalletCards}
          label="Budget travaux"
          scale={scale}
          value={isAtMax ? 'Aucun coût' : upgradeCost === null ? 'Coût à calculer' : missingBudget > 0 ? `Il manque ${formatCompactMoney(missingBudget, 1)}` : 'Budget prêt'}
        />
      </View>
      <Pressable
        accessibilityLabel={`Lancer l'amélioration ${config.title}`}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onUpgrade}
        style={({ pressed }) => [
          styles.upgradeButton,
          { backgroundColor: config.accent, minHeight: scale.s(29) },
          pressed && styles.pressedSoft,
          disabled && styles.disabled,
        ]}>
        <Wrench color="#08210A" size={scale.s(14)} strokeWidth={3} />
        <AppText style={[styles.upgradeButtonText, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
          {getUpgradeButtonLabel(facility, budgetMinor)}
        </AppText>
      </Pressable>
    </View>
  );
}

function MetricRow({
  accent,
  metric,
  scale,
}: {
  accent: string;
  metric: DetailMetric;
  scale: GameScale;
}) {
  const progress = `${Math.max(5, Math.min(100, metric.progress))}%` as `${number}%`;

  return (
    <View
      testID={`installation-detail-metric-row-${metric.id}`}
      style={[styles.metricRow, { minHeight: scale.s(28), paddingHorizontal: scale.s(8), paddingVertical: scale.s(5) }]}>
      <View style={styles.metricRowText}>
        <AppText numberOfLines={1} style={[styles.metricLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          {metric.label}
        </AppText>
        <View style={[styles.metricTrack, { height: scale.s(5) }]}>
          <View style={[styles.metricFill, { backgroundColor: accent, width: progress }]} />
        </View>
      </View>
      <AppText numberOfLines={1} style={[styles.metricValue, { color: accent, fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
        {metric.value}
      </AppText>
    </View>
  );
}

function StadiumTicketPanel({
  accent,
  activeCupTicket,
  disabled,
  draft,
  onChange,
  onSave,
  scale,
}: {
  accent: string;
  activeCupTicket: FinanceOffice['activeCupTicket'];
  disabled: boolean;
  draft: FinanceTicketSettings;
  onChange: (draft: FinanceTicketSettings) => void;
  onSave: () => void;
  scale: GameScale;
}) {
  return (
    <View style={[styles.ticketPanel, { gap: scale.s(6), padding: scale.s(8) }]}>
      <View style={styles.panelTitleRow}>
        <WalletCards color={accent} size={scale.s(15)} strokeWidth={2.7} />
        <AppText style={[styles.panelTitle, { fontSize: scale.fs(12), lineHeight: scale.fs(15) }]}>Tarifs billetterie</AppText>
      </View>
      <View style={[styles.ticketControlsRow, { gap: scale.s(7) }]}>
        <TicketPriceControl
          accent={accent}
          accessibilityName="prix billet championnat"
          label="Championnat"
          onChange={(delta) => onChange(updateTicketDraft(draft, 'championshipTicketPriceMinor', delta))}
          price={draft.championshipTicketPriceMinor}
          scale={scale}
        />
        <TicketPriceControl
          accent={accent}
          accessibilityName={`prix billet ${activeCupTicket.label}`}
          label={activeCupTicket.label}
          onChange={(delta) => onChange(updateTicketDraft(draft, activeCupTicket.key, delta))}
          price={draft[activeCupTicket.key]}
          scale={scale}
        />
      </View>
      <Pressable
        accessibilityLabel="Enregistrer tarifs billetterie"
        accessibilityRole="button"
        disabled={disabled}
        onPress={onSave}
        style={({ pressed }) => [
          styles.ticketSaveButton,
          { borderColor: accent, minHeight: scale.s(24) },
          pressed && styles.pressedSoft,
          disabled && styles.disabled,
        ]}>
        <Save color={accent} size={scale.s(12)} strokeWidth={2.8} />
        <AppText style={[styles.ticketSaveText, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          Enregistrer
        </AppText>
      </Pressable>
    </View>
  );
}

function TicketPriceControl({
  accent,
  accessibilityName,
  label,
  onChange,
  price,
  scale,
}: {
  accent: string;
  accessibilityName: string;
  label: string;
  onChange: (delta: number) => void;
  price: number;
  scale: GameScale;
}) {
  return (
    <View style={[styles.ticketControl, { minHeight: scale.s(42), padding: scale.s(6) }]}>
      <AppText numberOfLines={1} style={[styles.ticketControlLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {label}
      </AppText>
      <View style={styles.ticketStepper}>
        <StepButton
          accessibilityLabel={`Diminuer ${accessibilityName}`}
          accent={accent}
          icon={Minus}
          onPress={() => onChange(-10)}
          scale={scale}
        />
        <AppText style={[styles.ticketPriceValue, { color: accent, fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
          {formatNumber(price)} DZD
        </AppText>
        <StepButton
          accessibilityLabel={`Augmenter ${accessibilityName}`}
          accent={accent}
          icon={Plus}
          onPress={() => onChange(10)}
          scale={scale}
        />
      </View>
    </View>
  );
}

function StepButton({
  accent,
  accessibilityLabel,
  icon: Icon,
  onPress,
  scale,
}: {
  accent: string;
  accessibilityLabel: string;
  icon: LucideIcon;
  onPress: () => void;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.stepButton,
        { borderColor: accent, height: scale.s(21), width: scale.s(21) },
        pressed && styles.pressedSoft,
      ]}>
      <Icon color={accent} size={scale.s(12)} strokeWidth={3} />
    </Pressable>
  );
}

function StadiumInvestmentPanel({
  accent,
  budgetMinor,
  economy,
  facility,
  scale,
}: {
  accent: string;
  budgetMinor: number;
  economy: ClubEconomySummary;
  facility: FacilityView;
  scale: GameScale;
}) {
  const nextLevel = getNextFacilityLevel(facility);
  const progress = calculateLevelProgress(facility);
  const progressWidth = `${Math.max(4, progress)}%` as `${number}%`;
  const durationDays = estimateUpgradeDurationDays(facility);
  const upgradeCost = getFacilityUpgradeCostMinor(facility);
  const missingBudget = calculateMissingBudget(upgradeCost ?? 0, budgetMinor);
  const capacityGain = calculateStadiumCapacityGain(economy, facility);
  const maintenanceDelta = calculateStadiumMaintenanceDelta(economy, facility);
  const isAtMax = isFacilityAtMaxLevel(facility);

  return (
    <View
      testID="stadium-investment-panel"
      style={[styles.stadiumInvestmentPanel, { gap: scale.s(7), padding: scale.s(8) }]}>
      <View style={styles.investmentTitleRow}>
        <View style={styles.panelTitleRow}>
          <Sparkles color={accent} size={scale.s(15)} strokeWidth={2.7} />
          <AppText style={[styles.panelTitle, { fontSize: scale.fs(12), lineHeight: scale.fs(15) }]}>
            Investissement stade
          </AppText>
        </View>
        <View style={[styles.investmentLevelBadge, { borderColor: accent }]}>
          <AppText style={[styles.investmentLevelText, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
            {isAtMax ? 'Niveau maximum' : `Niv. ${facility.level} vers ${nextLevel}`}
          </AppText>
        </View>
      </View>

      <View style={[styles.investmentProgressBlock, { gap: scale.s(4), padding: scale.s(7) }]}>
        <View style={styles.investmentProgressHeader}>
          <AppText style={[styles.investmentLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
            Progression vers niveau {nextLevel}
          </AppText>
          <AppText style={[styles.investmentValue, { color: accent, fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
            {progress}% atteint
          </AppText>
        </View>
        <View style={[styles.metricTrack, { height: scale.s(5) }]}>
          <View style={[styles.metricFill, { backgroundColor: accent, width: progressWidth }]} />
        </View>
      </View>

      <View style={[styles.investmentFactsRow, { gap: scale.s(6) }]}>
        <InvestmentFact
          label="Temps estimé"
          scale={scale}
          value={durationDays > 0 ? `${durationDays} jours de travaux` : 'Terminé'}
        />
        <InvestmentFact
          label="Financement"
          scale={scale}
          value={upgradeCost === null ? 'Coût à calculer' : missingBudget > 0 ? `Il manque ${formatCompactMoney(missingBudget, 1)}` : 'Budget prêt'}
        />
      </View>

      <View style={[styles.investmentGainsBlock, { gap: scale.s(5), padding: scale.s(7) }]}>
        <AppText style={[styles.investmentLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          Gains au prochain niveau
        </AppText>
        <View style={[styles.investmentGainsRow, { gap: scale.s(6) }]}>
          <InvestmentGain accent={accent} label="Capacité" scale={scale} value={`+${formatNumber(capacityGain)} places`} />
          <InvestmentGain
            accent={accent}
            label="Entretien"
            scale={scale}
            value={`Entretien ${maintenanceDelta >= 0 ? '+' : '-'}${formatCompactMoney(Math.abs(maintenanceDelta), 1)}`}
          />
        </View>
      </View>
    </View>
  );
}

function InvestmentFact({
  label,
  scale,
  value,
}: {
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.investmentFact, { minHeight: scale.s(34), padding: scale.s(6) }]}>
      <AppText numberOfLines={1} style={[styles.investmentFactLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {label}
      </AppText>
      <AppText numberOfLines={1} style={[styles.investmentFactValue, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {value}
      </AppText>
    </View>
  );
}

function InvestmentGain({
  accent,
  label,
  scale,
  value,
}: {
  accent: string;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.investmentGain, { borderColor: accent, minHeight: scale.s(34), padding: scale.s(6) }]}>
      <AppText numberOfLines={1} style={[styles.investmentGainLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {label}
      </AppText>
      <AppText numberOfLines={1} style={[styles.investmentGainValue, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {value}
      </AppText>
    </View>
  );
}

function DevelopmentPanel({
  config,
  facility,
  scale,
}: {
  config: InstallationConfig;
  facility: FacilityView;
  scale: GameScale;
}) {
  return (
    <View style={[styles.developmentPanel, { gap: scale.s(5), padding: scale.s(8) }]}>
      <View style={styles.panelTitleRow}>
        <Sparkles color={config.accent} size={scale.s(15)} strokeWidth={2.7} />
        <AppText style={[styles.panelTitle, { fontSize: scale.fs(12), lineHeight: scale.fs(15) }]}>Développement</AppText>
      </View>
      <View style={[styles.developmentList, { gap: scale.s(4) }]}>
        {buildDevelopmentNotes(config.id, facility).map((note) => (
          <View key={note} style={styles.developmentRow}>
            <View style={[styles.developmentDot, { backgroundColor: config.accent }]} />
            <AppText numberOfLines={1} style={[styles.developmentText, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
              {note}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

function BoostGeneratorCard({
  accent,
  disabled,
  generator,
  onClaim,
  scale,
}: {
  accent: string;
  disabled: boolean;
  generator: BoostGenerator;
  onClaim: () => void;
  scale: GameScale;
}) {
  const pending = generator.balance?.pending ?? 0;
  const dailyAmount = generator.balance?.dailyAmount ?? 0;
  const maxPending = generator.balance?.maxPending ?? BOOST_PENDING_CAP;
  const stockProgress = `${Math.max(4, Math.min(100, (pending / maxPending) * 100))}%` as `${number}%`;
  const isFull = pending >= maxPending;

  return (
    <View style={[styles.generatorCard, { minHeight: scale.s(70), padding: scale.s(8) }]}>
      <View style={styles.metricTextRow}>
        <View style={styles.generatorTitleBlock}>
          <AppText numberOfLines={1} style={[styles.metricLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
            {generator.label}/jour
          </AppText>
          <AppText style={[styles.generatorHint, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
            {isFull ? 'Stock plein, génération stoppée' : 'Génération automatique quotidienne'}
          </AppText>
        </View>
        <AppText style={[styles.metricValue, { color: accent, fontSize: scale.fs(12), lineHeight: scale.fs(14) }]}>+{dailyAmount}</AppText>
      </View>
      <View style={styles.stockRow}>
        <AppText style={[styles.stockLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>Stock {generator.label.replace('Boost ', '').toLowerCase()}</AppText>
        <AppText
          style={[styles.stockValue, { color: accent, fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>{`${pending}/${maxPending}`}</AppText>
      </View>
      <View style={[styles.metricTrack, { height: scale.s(5) }]}>
        <View style={[styles.metricFill, { backgroundColor: accent, width: stockProgress }]} />
      </View>
      <Pressable
        accessibilityLabel={`Récupérer ${generator.balance?.label ?? generator.label}`}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onClaim}
        style={({ pressed }) => [
          styles.claimButton,
          { borderColor: accent, minHeight: scale.s(22) },
          pressed && styles.pressedSoft,
          disabled && styles.disabled,
        ]}>
        <AppText style={[styles.claimButtonText, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          Récupérer
        </AppText>
      </Pressable>
    </View>
  );
}

function InfoTile({
  accent,
  icon: Icon,
  label,
  scale,
  value,
}: {
  accent: string;
  icon: LucideIcon;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.infoTile, { minHeight: scale.s(46), padding: scale.s(7) }]}>
      <Icon color={accent} size={scale.s(15)} strokeWidth={2.6} />
      <View style={styles.infoText}>
        <AppText numberOfLines={1} style={[styles.infoLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          {label}
        </AppText>
        <AppText numberOfLines={1} style={[styles.infoValue, { color: accent, fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

function buildDetailMetrics(
  id: InstallationId,
  facility: FacilityView,
  economy: ClubEconomySummary,
  financeOffice: FinanceOffice | undefined,
  boostBalances: FacilityBoostBalance[],
): DetailMetric[] {
  switch (id) {
    case 'stadium': {
      const capacity = getStadiumCapacity(economy, facility);
      const activeCupTicket = financeOffice?.activeCupTicket ?? buildFallbackActiveCupTicket(economy);
      const leagueTicketPrice = financeOffice?.ticketSettings.championshipTicketPriceMinor ?? economy?.stadiumTicketPriceMinor ?? 0;
      const cupTicketPrice = activeCupTicket.priceMinor;

      return [
        {
          id: 'capacity',
          label: 'Capacité du stade',
          progress: progressFromRange(capacity, 1_500, 50_000),
          value: `${formatNumber(capacity)} places`,
        },
        {
          id: 'league-ticket',
          label: 'Tarif billet championnat',
          progress: progressFromRange(leagueTicketPrice, 100, 1_000),
          value: `${formatNumber(leagueTicketPrice)} DZD`,
        },
        {
          id: 'cup-ticket',
          label: `Tarif billet ${activeCupTicket.label}`,
          progress: progressFromRange(cupTicketPrice, 100, 1_250),
          value: `${formatNumber(cupTicketPrice)} DZD`,
        },
        {
          id: 'maintenance',
          label: 'Maintenance mensuelle',
          progress: progressFromRange(economy?.maintenanceMinor ?? 0, 100_000, 3_000_000),
          value: formatCompactMoney(economy?.maintenanceMinor ?? 0, 2),
        },
      ];
    }
    case 'infirmary': {
      const recoveryIntervalHours = calculateConditionRecoveryIntervalHours(facility.level);
      const careBoostsPerDay = getBoostDailyAmount(boostBalances, 'CARE', facility.level);
      const fatigueBoostsPerDay = getBoostDailyAmount(boostBalances, 'FATIGUE', facility.level);

      return [
        {
          id: 'upgrade',
          label: 'Amélioration',
          progress: calculateLevelProgress(facility),
          value: `Niv. ${facility.level}`,
        },
        {
          id: 'recovery',
          label: 'Récupération fatigue',
          progress: calculateConditionRecoveryProgress(facility.level),
          value: `${CONDITION_RECOVERY_POINTS}% / ${formatHours(recoveryIntervalHours)}h`,
        },
        {
          id: 'care-boosts',
          label: 'Boost soins/jour',
          progress: progressFromRange(careBoostsPerDay, 1, BOOST_DAILY_CAP),
          value: `+${careBoostsPerDay}`,
        },
        {
          id: 'fatigue-boosts',
          label: 'Boost fatigue/jour',
          progress: progressFromRange(fatigueBoostsPerDay, 1, BOOST_DAILY_CAP),
          value: `+${fatigueBoostsPerDay}`,
        },
      ];
    }
    case 'academy': {
      const quality = calculateAcademyQuality(facility.level);
      const potential = calculateAcademyPotential(facility.level);
      const moraleBoosts = getBoostDailyAmount(boostBalances, 'MORALE', facility.level);

      return [
        {
          id: 'upgrade',
          label: 'Amélioration',
          progress: calculateLevelProgress(facility),
          value: `Niv. ${facility.level}`,
        },
        {
          id: 'quality',
          label: 'Qualité joueurs',
          progress: quality,
          value: `${quality}%`,
        },
        {
          id: 'potential',
          label: 'Potentiel joueurs',
          progress: potential,
          value: `${potential}%`,
        },
        {
          id: 'morale-boosts',
          label: 'Boost moral/jour',
          progress: progressFromRange(moraleBoosts, 1, BOOST_DAILY_CAP),
          value: `+${moraleBoosts}`,
        },
      ];
    }
    case 'training': {
      const trainingQuality = calculateTrainingQuality(facility.level);
      const physicalRecovery = calculatePhysicalRecovery(facility.level);
      const attributeBoost = getBoostDailyAmount(boostBalances, 'ATTRIBUTE', facility.level);

      return [
        {
          id: 'upgrade',
          label: 'Amélioration',
          progress: calculateLevelProgress(facility),
          value: `Niv. ${facility.level}`,
        },
        {
          id: 'quality',
          label: "Qualité d'entraînement",
          progress: trainingQuality,
          value: `${trainingQuality}%`,
        },
        {
          id: 'attribute-boosts',
          label: 'Boost attribut/jour',
          progress: progressFromRange(attributeBoost, 1, BOOST_DAILY_CAP),
          value: `+${attributeBoost}`,
        },
        {
          id: 'recovery',
          label: 'Récupération physique',
          progress: physicalRecovery,
          value: `${physicalRecovery}%`,
        },
      ];
    }
  }
}

function getBoostDailyAmount(boostBalances: FacilityBoostBalance[], type: FacilityBoostType, fallbackLevel: number) {
  return boostBalances.find((boost) => boost.type === type)?.dailyAmount ?? calculateBoostsPerDay(fallbackLevel);
}

function buildDevelopmentNotes(id: InstallationId, facility: FacilityView) {
  switch (id) {
    case 'stadium':
      return [
        'Revenus domicile liés à la capacité et aux tarifs',
        'Entretien mensuel augmente avec les niveaux',
        getNextEffectLabel(facility) ? `Prochain effet : ${getNextEffectLabel(facility)}` : 'Niveau maximum atteint',
      ];
    case 'infirmary':
      return [
        'Soins + fatigue générés chaque jour selon le niveau',
        'Réduit le temps utile pour revenir après blessure',
        getNextEffectLabel(facility) ? `Prochain effet : ${getNextEffectLabel(facility)}` : 'Niveau maximum atteint',
      ];
    case 'academy':
      return [
        'Boost moral généré pour soutenir le groupe',
        'Améliore la qualité et le potentiel des jeunes',
        getNextEffectLabel(facility) ? `Prochain effet : ${getNextEffectLabel(facility)}` : 'Niveau maximum atteint',
      ];
    case 'training':
      return [
        'Boost attribut généré chaque jour selon le niveau',
        'Améliore la progression et la récupération physique',
        getNextEffectLabel(facility) ? `Prochain effet : ${getNextEffectLabel(facility)}` : 'Niveau maximum atteint',
      ];
  }
}

function confirmFacilityUpgrade({
  budgetMinor,
  config,
  economy,
  facility,
  onConfirm,
}: {
  budgetMinor: number;
  config: InstallationConfig;
  economy: ClubEconomySummary;
  facility: FacilityView;
  onConfirm: () => void;
}) {
  const upgradeCost = getFacilityUpgradeCostMinor(facility);
  if (upgradeCost === null) {
    onConfirm();
    return;
  }

  const nextBudgetMinor = Math.max(0, budgetMinor - upgradeCost);
  const maintenanceDeltaMinor = config.id === 'stadium'
    ? calculateStadiumMaintenanceDelta(economy, facility)
    : 0;
  const nextEffect = getNextEffectLabel(facility) ?? 'Niveau maximum atteint';

  Alert.alert(
    "Confirmer l'amélioration",
    [
      `${config.title} niveau ${facility.level} vers ${getNextFacilityLevel(facility)}`,
      `Coût: ${formatCompactMoney(upgradeCost, 1)}`,
      `Nouveau budget: ${formatCompactMoney(nextBudgetMinor, 1)}`,
      maintenanceDeltaMinor > 0 ? `Maintenance: +${formatCompactMoney(maintenanceDeltaMinor, 1)}` : 'Maintenance: stable',
      `Durée estimée: ${estimateUpgradeDurationDays(facility)} jours`,
      `Effet: ${nextEffect}`,
    ].join('\n'),
    [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Confirmer', onPress: onConfirm },
    ],
  );
}

function updateTicketDraft(draft: FinanceTicketSettings, key: TicketPriceKey, delta: number): FinanceTicketSettings {
  return {
    ...draft,
    [key]: Math.max(0, draft[key] + delta),
  };
}

function buildBoostGenerators(id: InstallationId, balances: FacilityBoostBalance[]): BoostGenerator[] {
  const boostByType = new Map(balances.map((balance) => [balance.type, balance]));

  switch (id) {
    case 'infirmary':
      return [
        { balance: boostByType.get('CARE'), label: 'Boost soins', type: 'CARE' },
        { balance: boostByType.get('FATIGUE'), label: 'Boost fatigue', type: 'FATIGUE' },
      ];
    case 'academy':
      return [{ balance: boostByType.get('MORALE'), label: 'Boost moral', type: 'MORALE' }];
    case 'training':
      return [{ balance: boostByType.get('ATTRIBUTE'), label: 'Boost attribut', type: 'ATTRIBUTE' }];
    case 'stadium':
      return [];
  }
}

function findFacility(facilitiesOffice: FacilitiesOffice | undefined, type: FacilityType) {
  return facilitiesOffice?.facilities.find((facility) => facility.type === type);
}

function buildFallbackFacility(config: InstallationConfig): FacilityView {
  return {
    canUpgrade: false,
    category: config.facilityType === 'STADIUM' ? 'STADIUM' : config.facilityType === 'ACADEMY' ? 'YOUTH' : config.facilityType === 'INFIRMARY' ? 'MEDICAL' : 'SPORTING',
    description: config.subtitle,
    effectLabel: 'Données en chargement',
    label: config.title,
    level: 1,
    maxLevel: FACILITY_MAX_LEVEL,
    nextEffectLabel: getFacilityEffectLabel(config.facilityType, 2),
    sortOrder: 1,
    type: config.facilityType,
    upgradeCostMinor: calculateFacilityUpgradeCost(config.facilityType, 1),
  };
}

function normalizeInstallationId(id: InstallationId | undefined): InstallationId {
  return id && id in installationConfigById ? id : 'stadium';
}

function calculateLevelProgress(facility: Pick<FacilityView, 'level' | 'maxLevel'>) {
  const maxLevel = getFacilityMaxLevel(facility);

  if (maxLevel <= 0) {
    return 0;
  }

  return boundedPercent((facility.level / maxLevel) * 100);
}

function calculateBoostsPerDay(level: number) {
  const normalizedLevel = Math.max(1, Math.min(FACILITY_MAX_LEVEL, Math.round(level)));
  const scaledAmount = 1 + ((normalizedLevel - 1) / (FACILITY_MAX_LEVEL - 1)) * (BOOST_DAILY_CAP - 1);

  return Math.max(1, Math.min(BOOST_DAILY_CAP, Math.round(scaledAmount)));
}

function calculateAcademyQuality(level: number) {
  return boundedPercent(60 + level * 5);
}

function calculateAcademyPotential(level: number) {
  return boundedPercent(66 + level * 3);
}

function calculateTrainingQuality(level: number) {
  return boundedPercent(66 + level * 4);
}

function calculatePhysicalRecovery(level: number) {
  return boundedPercent(62 + level * 4);
}

function calculateCupTicketPrice(leagueTicketPrice: number) {
  return Math.round((leagueTicketPrice * 1.25) / 10) * 10;
}

function buildFallbackActiveCupTicket(economy: ClubEconomySummary): FinanceOffice['activeCupTicket'] {
  const championshipPrice = economy?.stadiumTicketPriceMinor ?? 0;

  return {
    key: 'wilayaCupTicketPriceMinor',
    label: 'Coupe Wilaya',
    priceMinor: calculateCupTicketPrice(championshipPrice),
  };
}

function estimateUpgradeDurationDays(facility: FacilityView) {
  if (isFacilityAtMaxLevel(facility)) {
    return 0;
  }

  return Math.max(2, Math.round(facility.level + 2));
}

function getNextFacilityLevel(facility: FacilityView) {
  if (isFacilityAtMaxLevel(facility)) {
    return facility.level;
  }

  return Math.min(facility.level + 1, getFacilityMaxLevel(facility));
}

function isFacilityAtMaxLevel(facility: FacilityView) {
  return facility.level >= getFacilityMaxLevel(facility);
}

function getUpgradeButtonLabel(facility: FacilityView, budgetMinor: number) {
  if (isFacilityAtMaxLevel(facility)) {
    return 'Niveau maximum';
  }
  const upgradeCost = getFacilityUpgradeCostMinor(facility);
  if (upgradeCost === null) {
    return 'Coût indisponible';
  }
  if (calculateMissingBudget(upgradeCost, budgetMinor) > 0) {
    return 'Budget insuffisant';
  }

  return "Lancer l'amélioration";
}

function canStartFacilityUpgrade(facility: FacilityView, budgetMinor: number) {
  if (isFacilityAtMaxLevel(facility)) {
    return false;
  }
  const upgradeCost = getFacilityUpgradeCostMinor(facility);

  return upgradeCost !== null && (facility.canUpgrade || budgetMinor >= upgradeCost);
}

function calculateMissingBudget(upgradeCostMinor: number, budgetMinor: number) {
  return Math.max(0, upgradeCostMinor - budgetMinor);
}

function getStadiumCapacity(economy: ClubEconomySummary, facility: FacilityView) {
  return economy?.stadiumCapacity ?? extractFirstNumber(facility.effectLabel);
}

function calculateStadiumCapacityGain(economy: ClubEconomySummary, facility: FacilityView) {
  const currentCapacity = getStadiumCapacity(economy, facility);
  const nextEffectLabel = getNextEffectLabel(facility);
  const nextCapacity = nextEffectLabel ? extractFirstNumber(nextEffectLabel) : currentCapacity;

  return Math.max(0, nextCapacity - currentCapacity);
}

function calculateStadiumMaintenanceDelta(economy: ClubEconomySummary, facility: FacilityView) {
  const currentNumbers = extractNumbers(facility.effectLabel);
  const nextNumbers = extractNumbers(getNextEffectLabel(facility) ?? '');
  const currentMaintenance = currentNumbers[1] ?? economy?.maintenanceMinor ?? 0;
  const nextMaintenance = nextNumbers[1] ?? currentMaintenance;

  return nextMaintenance - currentMaintenance;
}

function getFacilityMaxLevel(facility: Pick<FacilityView, 'maxLevel'>) {
  return Math.max(FACILITY_MAX_LEVEL, facility.maxLevel);
}

function getNextEffectLabel(facility: FacilityView) {
  if (facility.nextEffectLabel) {
    return facility.nextEffectLabel;
  }
  if (isFacilityAtMaxLevel(facility)) {
    return null;
  }

  return getFacilityEffectLabel(facility.type, getNextFacilityLevel(facility));
}

function getFacilityUpgradeCostMinor(facility: FacilityView) {
  if (facility.upgradeCostMinor !== null) {
    return facility.upgradeCostMinor;
  }
  if (isFacilityAtMaxLevel(facility)) {
    return null;
  }

  return calculateFacilityUpgradeCost(facility.type, facility.level);
}

function getFacilityEffectLabel(type: FacilityType, level: number) {
  return facilityUpgradeDefinitions[type].effectLabel(level);
}

function calculateFacilityUpgradeCost(type: FacilityType, level: number) {
  if (level >= FACILITY_MAX_LEVEL) {
    return null;
  }
  const definition = facilityUpgradeDefinitions[type];

  return roundToNearest(definition.baseUpgradeCostMinor * (definition.upgradeGrowth ** (level - 1)), 10_000);
}

function calculateStadiumCapacityByLevel(level: number) {
  const previousLevels = Math.max(0, level - 1);
  const growthBonus = (previousLevels * Math.max(0, previousLevels - 1) * 200) / 2;

  return 1_500 + previousLevels * 700 + growthBonus;
}

function calculateStadiumMaintenanceByLevel(level: number) {
  const previousLevels = Math.max(0, level - 1);
  const growthBonus = (previousLevels * Math.max(0, previousLevels - 1) * 1_000) / 2;

  return 15_000 + previousLevels * 7_000 + growthBonus;
}

function roundToNearest(value: number, nearest: number) {
  return Math.round(value / nearest) * nearest;
}

function extractFirstNumber(text: string) {
  const match = text.match(/\d[\d\s]*/);
  return match ? Number(match[0].replace(/\s/g, '')) : 0;
}

function extractNumbers(text: string) {
  return (text.match(/\d[\d\s]*/g) ?? []).map((match) => Number(match.replace(/\s/g, '')));
}

function progressFromRange(value: number, min: number, max: number) {
  if (max <= min) {
    return 0;
  }

  return boundedPercent(((value - min) / (max - min)) * 100);
}

function calculateConditionRecoveryIntervalHours(level: number) {
  const normalizedLevel = Math.max(1, Math.min(FACILITY_MAX_LEVEL, Math.round(level)));
  const speedGain =
    ((normalizedLevel - 1) / (FACILITY_MAX_LEVEL - 1)) *
    (CONDITION_RECOVERY_BASE_INTERVAL_HOURS - CONDITION_RECOVERY_MIN_INTERVAL_HOURS);

  return roundToPrecision(CONDITION_RECOVERY_BASE_INTERVAL_HOURS - speedGain, 2);
}

function calculateConditionRecoveryProgress(level: number) {
  const interval = calculateConditionRecoveryIntervalHours(level);
  return progressFromRange(
    CONDITION_RECOVERY_BASE_INTERVAL_HOURS - interval,
    0,
    CONDITION_RECOVERY_BASE_INTERVAL_HOURS - CONDITION_RECOVERY_MIN_INTERVAL_HOURS,
  );
}

function roundToPrecision(value: number, precision: number) {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

function boundedPercent(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function formatNumber(value: number) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatHours(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace('.', ',');
}

function formatCompactMoney(value: number, decimals: 1 | 2) {
  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  if (absolute >= 1_000_000) {
    const millions = absolute / 1_000_000;
    const formatted = millions.toFixed(decimals).replace(/,?0+$/, '').replace('.', ',');
    return `${sign}${formatted} M DZD`;
  }

  return `${sign}${formatNumber(absolute)} DZD`;
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,8,18,0.32)' },
  background: { flex: 1 },
  backButton: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.74)', borderColor: 'rgba(220,235,255,0.45)', borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  claimButton: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: 'rgba(3,18,30,0.68)', borderRadius: 6, borderWidth: 1, justifyContent: 'center' },
  claimButtonText: { fontWeight: '900', textTransform: 'uppercase' },
  content: { flex: 1, width: '100%' },
  developmentDot: { borderRadius: 999, height: 5, width: 5 },
  developmentList: { alignSelf: 'stretch' },
  developmentPanel: { backgroundColor: 'rgba(4,20,34,0.88)', borderColor: 'rgba(145,185,225,0.36)', borderRadius: 8, borderWidth: 1, flexShrink: 0 },
  developmentRow: { alignItems: 'center', flexDirection: 'row', gap: 6, minWidth: 0 },
  developmentText: { color: '#C8D3DF', flex: 1, fontWeight: '800' },
  detailGrid: { flex: 1, flexDirection: 'row', minHeight: 0 },
  disabled: { opacity: 0.48 },
  eyebrow: { fontWeight: '900', textTransform: 'uppercase' },
  generatorCard: { backgroundColor: 'rgba(4,20,34,0.9)', borderColor: 'rgba(145,185,225,0.28)', borderRadius: 8, borderWidth: 1, flex: 1, gap: 4, minWidth: 0 },
  generatorGrid: { flexDirection: 'row' },
  generatorHint: { color: '#8EA4B8', fontWeight: '700' },
  generatorsPanel: { backgroundColor: 'rgba(4,20,34,0.88)', borderColor: 'rgba(145,185,225,0.36)', borderRadius: 8, borderWidth: 1, flexShrink: 0 },
  generatorTitleBlock: { flex: 1, minWidth: 0 },
  header: { alignItems: 'center', backgroundColor: 'rgba(4,20,34,0.92)', borderColor: 'rgba(190,205,215,0.52)', borderRadius: 8, borderWidth: 1, flexDirection: 'row', flexShrink: 0, gap: 9 },
  headerIcon: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.74)', borderRadius: 9, borderWidth: 1, justifyContent: 'center' },
  headerText: { flex: 1, minWidth: 0 },
  heroDescription: { color: '#C8D3DF', fontWeight: '700' },
  heroLabel: { fontWeight: '900', textTransform: 'uppercase' },
  heroPanel: { backgroundColor: 'rgba(4,20,34,0.9)', borderColor: 'rgba(145,185,225,0.36)', borderRadius: 8, borderWidth: 1, justifyContent: 'space-between' },
  heroTitle: { color: '#FFFFFF', fontWeight: '900' },
  heroTitleBlock: { flex: 1, minWidth: 0 },
  heroTopRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  infoLabel: { color: '#AFC0D0', fontWeight: '800' },
  infoText: { flex: 1, minWidth: 0 },
  infoTile: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.72)', borderColor: 'rgba(145,185,225,0.24)', borderRadius: 7, borderWidth: 1, flex: 1, flexDirection: 'row', gap: 7, minWidth: 0 },
  infoValue: { fontWeight: '900' },
  investmentFact: { backgroundColor: 'rgba(3,18,30,0.72)', borderColor: 'rgba(145,185,225,0.22)', borderRadius: 7, borderWidth: 1, flex: 1, gap: 2, minWidth: 0 },
  investmentFactLabel: { color: '#AFC0D0', fontWeight: '800', textTransform: 'uppercase' },
  investmentFactValue: { color: '#EAF3FF', fontWeight: '900' },
  investmentFactsRow: { flexDirection: 'row' },
  investmentGain: { backgroundColor: 'rgba(3,18,30,0.72)', borderRadius: 7, borderWidth: 1, flex: 1, gap: 2, minWidth: 0 },
  investmentGainLabel: { color: '#AFC0D0', fontWeight: '800', textTransform: 'uppercase' },
  investmentGainsBlock: { backgroundColor: 'rgba(3,18,30,0.48)', borderColor: 'rgba(145,185,225,0.22)', borderRadius: 7, borderWidth: 1 },
  investmentGainsRow: { flexDirection: 'row' },
  investmentGainValue: { fontWeight: '900' },
  investmentLabel: { color: '#DCE8F6', fontWeight: '900' },
  investmentLevelBadge: { backgroundColor: 'rgba(3,18,30,0.72)', borderRadius: 999, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3 },
  investmentLevelText: { fontWeight: '900' },
  investmentProgressBlock: { backgroundColor: 'rgba(3,18,30,0.72)', borderColor: 'rgba(145,185,225,0.22)', borderRadius: 7, borderWidth: 1 },
  investmentProgressHeader: { alignItems: 'center', flexDirection: 'row', gap: 7, justifyContent: 'space-between' },
  investmentTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 7, justifyContent: 'space-between' },
  investmentValue: { fontWeight: '900', textAlign: 'right' },
  leftColumn: { flex: 0.82, minWidth: 0 },
  levelBadge: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.74)', borderRadius: 8, borderWidth: 1, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 5 },
  levelLabel: { color: '#AFC0D0', fontWeight: '800' },
  levelValue: { fontWeight: '900' },
  loadingPanel: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  metricFill: { borderRadius: 999, height: '100%' },
  metricLabel: { color: '#DCE8F6', fontWeight: '900' },
  metricRow: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.72)', borderColor: 'rgba(145,185,225,0.24)', borderRadius: 7, borderWidth: 1, flexDirection: 'row', gap: 8, minWidth: 0 },
  metricRowText: { flex: 1.3, gap: 3, minWidth: 0 },
  metricsList: { alignSelf: 'stretch', flexDirection: 'column' },
  metricsPanel: { backgroundColor: 'rgba(4,20,34,0.88)', borderColor: 'rgba(145,185,225,0.36)', borderRadius: 8, borderWidth: 1, flexShrink: 0, minHeight: 0 },
  metricTextRow: { alignItems: 'center', flexDirection: 'row', gap: 7 },
  metricTrack: { backgroundColor: 'rgba(145,185,225,0.22)', borderRadius: 999, overflow: 'hidden', width: '100%' },
  metricValue: { flex: 0.62, fontWeight: '900', textAlign: 'right' },
  nextEffectBox: { backgroundColor: 'rgba(3,18,30,0.7)', borderColor: 'rgba(145,185,225,0.22)', borderRadius: 7, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7 },
  nextEffectLabel: { color: '#AFC0D0', fontWeight: '800', textTransform: 'uppercase' },
  nextEffectValue: { color: '#EAF3FF', fontWeight: '900' },
  panelTitle: { color: '#FFFFFF', fontWeight: '900' },
  panelTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 7 },
  pressedSoft: { opacity: 0.72 },
  progressRing: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.74)', borderRadius: 999, borderWidth: 2, justifyContent: 'center' },
  progressRingLabel: { color: '#AFC0D0', fontWeight: '800' },
  progressRingValue: { fontWeight: '900' },
  rightColumn: { flex: 1.55, minWidth: 0 },
  rightScrollContent: { flexGrow: 1 },
  screen: { flex: 1, overflow: 'hidden' },
  stockLabel: { color: '#AFC0D0', fontWeight: '800' },
  stockRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  stockValue: { fontWeight: '900' },
  stadiumInvestmentPanel: { backgroundColor: 'rgba(4,20,34,0.88)', borderColor: 'rgba(145,185,225,0.36)', borderRadius: 8, borderWidth: 1, flexShrink: 0 },
  stepButton: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.72)', borderRadius: 6, borderWidth: 1, justifyContent: 'center' },
  subtitle: { color: '#AFC0D0', fontWeight: '700' },
  ticketControl: { backgroundColor: 'rgba(3,18,30,0.72)', borderColor: 'rgba(145,185,225,0.24)', borderRadius: 7, borderWidth: 1, flex: 1, gap: 5, minWidth: 0 },
  ticketControlLabel: { color: '#DCE8F6', fontWeight: '900' },
  ticketControlsRow: { flexDirection: 'row' },
  ticketPanel: { backgroundColor: 'rgba(4,20,34,0.88)', borderColor: 'rgba(145,185,225,0.36)', borderRadius: 8, borderWidth: 1, flexShrink: 0 },
  ticketPriceValue: { flex: 1, fontWeight: '900', textAlign: 'center' },
  ticketSaveButton: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: 'rgba(3,18,30,0.72)', borderRadius: 6, borderWidth: 1, flexDirection: 'row', gap: 5, justifyContent: 'center' },
  ticketSaveText: { fontWeight: '900', textTransform: 'uppercase' },
  ticketStepper: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  title: { color: '#FFFFFF', fontWeight: '900' },
  upgradeButton: { alignItems: 'center', borderColor: 'rgba(226,255,189,0.68)', borderRadius: 7, borderWidth: 1, flexDirection: 'row', gap: 6, justifyContent: 'center' },
  upgradeButtonText: { color: '#08210A', fontWeight: '900', textTransform: 'uppercase' },
  upgradeInfoRow: { flexDirection: 'row', gap: 7 },
  upgradePanel: { backgroundColor: 'rgba(4,20,34,0.88)', borderColor: 'rgba(145,185,225,0.36)', borderRadius: 8, borderWidth: 1, flexShrink: 0 },
});
