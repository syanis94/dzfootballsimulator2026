import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import {
  Building2,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Home,
  Menu,
  Shield,
  Trophy,
  Users,
  WalletCards,
  Wrench,
} from 'lucide-react-native';
import { ActivityIndicator, Image, ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClubAssetImage } from '@/features/clubs/components/club-asset-image';
import { getMyClub, type Club } from '@/features/clubs/api/clubs-api';
import {
  claimGeneratedBoost,
  getMyClubFacilities,
  type FacilitiesOffice,
  type FacilityBoostType,
  type FacilityType,
} from '@/features/facilities/api/facilities-api';
import { getMyClubFinance, type FinanceOffice } from '@/features/finances/api/finances-api';
import { FriendsButton } from '@/features/friends/components/friends-button';
import { ManagerNotificationsButton } from '@/features/notifications/components/manager-notifications-button';
import { AppText } from '@/shared/components/app-text';
import { GameTopButton, GameTopControls } from '@/shared/components/game-top-controls';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../assets/backgroundnologo.png');
const managerOfficeImage = require('../../../assets/images/manager-office.png');
const FACILITY_MAX_LEVEL = 20;
const BOOST_DAILY_CAP = 12;
const CONDITION_RECOVERY_POINTS = 30;
const CONDITION_RECOVERY_BASE_INTERVAL_HOURS = 5;
const CONDITION_RECOVERY_MIN_INTERVAL_HOURS = 2;
const boostAttributeImage = require('../../../assets/images/boosts/boost-attribute.png');
const boostCareImage = require('../../../assets/images/boosts/boost-care.png');
const boostFatigueImage = require('../../../assets/images/boosts/boost-fatigue.png');
const boostMoraleImage = require('../../../assets/images/boosts/boost-morale.png');
const clubCustomizeRoute = '/club/customize' as Href;
const managerOfficeRoute = '/club/manager-office' as Href;

type ClubIcon = typeof Trophy;
type InstallationId = 'academy' | 'infirmary' | 'stadium' | 'training';
type ClubEconomySummary = Club['economySummary'];
type FacilityView = FacilitiesOffice['facilities'][number];
type FacilityBoostBalance = FacilitiesOffice['boostBalances'][number];

type InstallationStatData = {
  id: string;
  label: string;
  progress: number;
  value: string;
};

type InstallationButtonData = {
  description: string;
  icon: ClubIcon;
  id: InstallationId;
  level: number;
  metric: string;
  stats: InstallationStatData[];
  title: string;
};

const facilityPresentationByType: Record<FacilityType, { icon: ClubIcon; id: InstallationId }> = {
  ACADEMY: {
    icon: GraduationCap,
    id: 'academy',
  },
  INFIRMARY: {
    icon: HeartPulse,
    id: 'infirmary',
  },
  STADIUM: {
    icon: Home,
    id: 'stadium',
  },
  TRAINING_CENTER: {
    icon: Dumbbell,
    id: 'training',
  },
};

const boostImageByType: Record<FacilityBoostType, ImageSourcePropType> = {
  ATTRIBUTE: boostAttributeImage,
  CARE: boostCareImage,
  FATIGUE: boostFatigueImage,
  MORALE: boostMoraleImage,
};

function installationRoute(id: InstallationId) {
  return `/club/installations/${id}` as Href;
}

export default function ClubTabScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryFn: getMyClub,
    queryKey: ['my-club'],
  });
  const club = data?.club;
  const economy = club?.economySummary;
  const clubName = club?.name ?? 'Bejaia FC';
  const clubCrestUrl = club?.crestUrl ?? club?.assets?.crest?.url ?? null;
  const { data: facilitiesData, isLoading: isFacilitiesLoading } = useQuery({
    enabled: Boolean(club),
    queryFn: getMyClubFacilities,
    queryKey: ['my-club-facilities'],
  });
  const { data: financeData, isLoading: isFinanceLoading } = useQuery({
    enabled: Boolean(club),
    queryFn: getMyClubFinance,
    queryKey: ['my-club-finance'],
  });
  const claimBoostMutation = useMutation({
    mutationFn: claimGeneratedBoost,
    onSuccess: (response) => {
      queryClient.setQueryData(['my-club-facilities'], response);
    },
  });
  const facilitiesOffice = facilitiesData?.facilities;
  const financeOffice = financeData?.finance;
  const budgetMinor = financeOffice?.accounting.budgetMinor ?? economy?.budgetMinor ?? club?.budgetMinor ?? 42_500_000;
  const netBalanceMinor = financeOffice?.accounting.projectedNetBeforeSalaryMinor ?? economy?.netBalanceMinor ?? 8_400_000;
  const maintenanceMinor = financeOffice?.accounting.maintenanceMinor ?? economy?.maintenanceMinor ?? 1_250_000;
  const displayedFacilities = facilitiesOffice?.facilities.length
    ? facilitiesOffice.facilities
    : buildFallbackFacilities(economy);
  const installationButtons = buildInstallationButtons(displayedFacilities, economy, facilitiesOffice?.boostBalances ?? [], financeOffice);
  const facilitiesProgress = calculateFacilitiesProgress(displayedFacilities);
  const isScreenLoading = isLoading || (Boolean(club) && (isFacilitiesLoading || isFinanceLoading));

  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={[]} style={styles.screen}>
        <GameTopControls
          left={<GameTopButton icon={Menu} label="Menu principal" scale={scale} />}
          right={[
            <FriendsButton key="friends" scale={scale} />,
            <ManagerNotificationsButton key="notifications" scale={scale} />,
          ]}
          scale={scale}
          style={{ left: scale.sx(12), right: scale.sx(12), top: scale.sy(8) }}
        />

        <View style={[styles.content, { gap: scale.s(7), paddingBottom: scale.s(46), paddingHorizontal: scale.sx(42), paddingTop: scale.sy(6) }]}>
          <BrandTitle scale={scale} />

          {isScreenLoading ? (
            <View style={styles.loadingPanel}>
              <ActivityIndicator color="#99E600" />
            </View>
          ) : (
            <>
              <OverviewBar
                budgetLabel={formatCompactMoney(budgetMinor, 1)}
                clubMeta={buildClubMeta(club)}
                clubName={clubName}
                crestUrl={clubCrestUrl}
                facilitiesProgressLabel={`Niveau global : ${facilitiesProgress}%`}
                facilitiesStars={formatStarRating(facilitiesProgress)}
                maintenanceLabel={formatCompactMoney(maintenanceMinor, 2)}
                maintenanceNextLabel={`Prochaine : ${formatNextMonthlyMaintenanceDate()}`}
                netLabel={`(+${formatCompactMoney(netBalanceMinor, 1)})`}
                scale={scale}
              />

              <View style={[styles.sectionHeader, { marginTop: scale.s(1) }]}>
                <AppText style={[styles.sectionTitle, { fontSize: scale.fs(12), lineHeight: scale.fs(15) }]}>Installations du club</AppText>
                <AppText style={[styles.sectionHint, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>Niveaux, revenus et ressources générées.</AppText>
              </View>

              <GeneratedBoostsBar
                boosts={facilitiesOffice?.boostBalances ?? []}
                isClaiming={claimBoostMutation.isPending}
                onClaim={(type) => claimBoostMutation.mutate(type)}
                scale={scale}
              />

              <View testID="club-installation-buttons" style={[styles.buttonGrid, { gap: scale.s(7) }]}>
                <ManagerOfficeGridCard key="manager-office" scale={scale} testID="club-manager-office-grid-card" />
                {installationButtons.map((installation) => (
                  <InstallationButton data={installation} key={installation.title} scale={scale} />
                ))}
              </View>
            </>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function buildInstallationButtons(
  facilities: FacilityView[],
  economy: ClubEconomySummary,
  boostBalances: FacilityBoostBalance[],
  financeOffice: FinanceOffice | undefined,
): InstallationButtonData[] {
  return [...facilities]
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((facility) => {
      const presentation = facilityPresentationByType[facility.type];

      return {
        description: facility.description,
        icon: presentation.icon,
        id: presentation.id,
        level: facility.level,
        metric: buildInstallationMetric(facility, economy),
        stats: buildInstallationStats(facility, economy, boostBalances, financeOffice),
        title: facility.label,
      };
    });
}

function buildFallbackFacilities(economy: ClubEconomySummary): FacilityView[] {
  return [
    {
      canUpgrade: false,
      category: 'STADIUM',
      description: 'Capacité, billetterie et coût d’entretien du stade.',
      effectLabel: `${formatNumber(economy?.stadiumCapacity ?? 1_500)} places`,
      label: 'Stade',
      level: 1,
      maxLevel: FACILITY_MAX_LEVEL,
      nextEffectLabel: null,
      sortOrder: 1,
      type: 'STADIUM',
      upgradeCostMinor: null,
    },
    {
      canUpgrade: false,
      category: 'MEDICAL',
      description: 'Récupération, fatigue et gestion des blessures.',
      effectLabel: 'Récupération de base',
      label: 'Infirmerie',
      level: 1,
      maxLevel: FACILITY_MAX_LEVEL,
      nextEffectLabel: null,
      sortOrder: 2,
      type: 'INFIRMARY',
      upgradeCostMinor: null,
    },
    {
      canUpgrade: false,
      category: 'YOUTH',
      description: 'Développement des jeunes et potentiel futur.',
      effectLabel: 'Formation locale',
      label: 'Centre de formation',
      level: 1,
      maxLevel: FACILITY_MAX_LEVEL,
      nextEffectLabel: null,
      sortOrder: 3,
      type: 'ACADEMY',
      upgradeCostMinor: null,
    },
    {
      canUpgrade: false,
      category: 'SPORTING',
      description: 'Progression quotidienne, forme et travail tactique.',
      effectLabel: 'Entraînement de base',
      label: "Centre d'entraînement",
      level: 1,
      maxLevel: FACILITY_MAX_LEVEL,
      nextEffectLabel: null,
      sortOrder: 4,
      type: 'TRAINING_CENTER',
      upgradeCostMinor: null,
    },
  ];
}


function buildInstallationMetric(facility: FacilityView, economy: ClubEconomySummary) {
  switch (facility.type) {
    case 'STADIUM':
      return `${formatNumber(getStadiumCapacity(economy, facility))} places`;
    case 'INFIRMARY':
    case 'ACADEMY':
    case 'TRAINING_CENTER':
      return `${calculateLevelProgress(facility)}% global`;
  }
}

function buildInstallationStats(
  facility: FacilityView,
  economy: ClubEconomySummary,
  boostBalances: FacilityBoostBalance[],
  financeOffice: FinanceOffice | undefined,
): InstallationStatData[] {
  const upgradeStat = {
    id: 'upgrade',
    label: 'Amélioration',
    progress: calculateLevelProgress(facility),
    value: `Niv. ${facility.level}`,
  };

  switch (facility.type) {
    case 'STADIUM': {
      const capacity = getStadiumCapacity(economy, facility);
      const leagueTicketPrice = financeOffice?.ticketSettings.championshipTicketPriceMinor ?? economy?.stadiumTicketPriceMinor ?? 0;
      const cupTicketPrice = financeOffice?.activeCupTicket.priceMinor ?? calculateCupTicketPrice(leagueTicketPrice);

      return [
        upgradeStat,
        {
          id: 'capacity',
          label: 'Capacité',
          progress: progressFromRange(capacity, 1_500, 50_000),
          value: formatNumber(capacity),
        },
        {
          id: 'league-ticket',
          label: 'Tarif billet championnat',
          progress: progressFromRange(leagueTicketPrice, 100, 1_000),
          value: `${formatNumber(leagueTicketPrice)} DZD`,
        },
        {
          id: 'cup-ticket',
          label: 'Tarif billet coupe',
          progress: progressFromRange(cupTicketPrice, 100, 1_250),
          value: `${formatNumber(cupTicketPrice)} DZD`,
        },
      ];
    }
    case 'INFIRMARY': {
      const recoveryIntervalHours = calculateConditionRecoveryIntervalHours(facility.level);
      const careBoostsPerDay = getBoostDailyAmount(boostBalances, 'CARE', facility.level);
      const fatigueBoostsPerDay = getBoostDailyAmount(boostBalances, 'FATIGUE', facility.level);

      return [
        upgradeStat,
        {
          id: 'recovery-speed',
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
    case 'ACADEMY': {
      const quality = calculateAcademyQuality(facility.level);
      const potential = calculateAcademyPotential(facility.level);
      const moraleBoosts = getBoostDailyAmount(boostBalances, 'MORALE', facility.level);

      return [
        upgradeStat,
        {
          id: 'player-quality',
          label: 'Qualité joueurs',
          progress: quality,
          value: `${quality}%`,
        },
        {
          id: 'player-potential',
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
    case 'TRAINING_CENTER': {
      const trainingQuality = calculateTrainingQuality(facility.level);
      const attributeBoost = getBoostDailyAmount(boostBalances, 'ATTRIBUTE', facility.level);
      const physicalRecovery = calculatePhysicalRecovery(facility.level);

      return [
        upgradeStat,
        {
          id: 'training-quality',
          label: "Qualité d'entraînement",
          progress: trainingQuality,
          value: `${trainingQuality}%`,
        },
        {
          id: 'physical-recovery',
          label: 'Récupération physique',
          progress: physicalRecovery,
          value: `${physicalRecovery}%`,
        },
                {
          id: 'attribute-boosts',
          label: 'Boost attribut/jour',
          progress: progressFromRange(attributeBoost, 1, BOOST_DAILY_CAP),
          value: `+${attributeBoost}`,
        },
      ];
    }
  }
}

function calculateFacilitiesProgress(facilities: FacilityView[]) {
  if (facilities.length === 0) {
    return 0;
  }

  const progress = facilities.reduce((sum, facility) => sum + calculateLevelProgress(facility), 0) / facilities.length;
  return boundedPercent(progress);
}

function calculateLevelProgress(facility: Pick<FacilityView, 'level' | 'maxLevel'>) {
  if (facility.maxLevel <= 0) {
    return 0;
  }

  return boundedPercent((facility.level / facility.maxLevel) * 100);
}

function calculateBoostsPerDay(level: number) {
  const normalizedLevel = Math.max(1, Math.min(FACILITY_MAX_LEVEL, Math.round(level)));
  const scaledAmount = 1 + ((normalizedLevel - 1) / (FACILITY_MAX_LEVEL - 1)) * (BOOST_DAILY_CAP - 1);

  return Math.max(1, Math.min(BOOST_DAILY_CAP, Math.round(scaledAmount)));
}

function getBoostDailyAmount(boostBalances: FacilityBoostBalance[], type: FacilityBoostType, fallbackLevel: number) {
  return boostBalances.find((boost) => boost.type === type)?.dailyAmount ?? calculateBoostsPerDay(fallbackLevel);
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

function getStadiumCapacity(economy: ClubEconomySummary, facility: FacilityView) {
  return economy?.stadiumCapacity ?? extractFirstNumber(facility.effectLabel);
}

function extractFirstNumber(text: string) {
  const match = text.match(/\d[\d\s]*/);
  return match ? Number(match[0].replace(/\s/g, '')) : 0;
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

function formatStarRating(progress: number) {
  const filledStars = Math.max(0, Math.min(5, Math.round(progress / 20)));
  return `${'★'.repeat(filledStars)}${'☆'.repeat(5 - filledStars)}`;
}

function GeneratedBoostsBar({
  boosts,
  isClaiming,
  onClaim,
  scale,
}: {
  boosts: FacilityBoostBalance[];
  isClaiming: boolean;
  onClaim: (type: FacilityBoostType) => void;
  scale: GameScale;
}) {
  const generatedBoosts = boosts.filter((boost) => boost.pending > 0);

  if (generatedBoosts.length === 0) {
    return null;
  }

  return (
    <View testID="club-generated-boosts" style={[styles.generatedBoostsBar, { gap: scale.s(6), minHeight: scale.s(28), padding: scale.s(5) }]}>
      <AppText numberOfLines={1} style={[styles.generatedBoostsTitle, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        Boosts générés
      </AppText>
      <View style={[styles.generatedBoostsList, { gap: scale.s(5) }]}>
        {generatedBoosts.map((boost) => (
          <GeneratedBoostButton
            boost={boost}
            disabled={isClaiming}
            key={boost.type}
            onClaim={onClaim}
            scale={scale}
          />
        ))}
      </View>
    </View>
  );
}

function GeneratedBoostButton({
  boost,
  disabled,
  onClaim,
  scale,
}: {
  boost: FacilityBoostBalance;
  disabled: boolean;
  onClaim: (type: FacilityBoostType) => void;
  scale: GameScale;
}) {
  const image = boostImageByType[boost.type];

  return (
    <Pressable
      accessibilityLabel={`Récupérer ${boost.label} +${boost.pending}`}
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => onClaim(boost.type)}
      style={({ pressed }) => [
        styles.generatedBoostButton,
        { minHeight: scale.s(23), paddingHorizontal: scale.s(7) },
        pressed && styles.pressedSoft,
        disabled && styles.disabled,
      ]}>
      <Image
        resizeMode="contain"
        source={image}
        style={[styles.generatedBoostIconImage, { height: scale.s(15), width: scale.s(15) }]}
        testID={`club-generated-boost-icon-${boost.type}`}
      />
      <AppText numberOfLines={1} style={[styles.generatedBoostLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {boost.label}
      </AppText>
      <AppText style={[styles.generatedBoostValue, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>+{boost.pending}</AppText>
    </Pressable>
  );
}

function BrandTitle({ scale }: { scale: GameScale }) {
  return (
    <View style={[styles.brandArea, { height: scale.s(47) }]}>
      <View style={styles.brandLogo}>
        <AppText style={[styles.logoDz, { fontSize: scale.fs(20), lineHeight: scale.fs(22) }]}>DZ</AppText>
        <View style={styles.logoSide}>
          <AppText style={[styles.logoFootball, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>Football</AppText>
          <AppText style={[styles.logoYear, { fontSize: scale.fs(10), lineHeight: scale.fs(11) }]}>2026</AppText>
        </View>
      </View>
      <View style={[styles.titleRow, { gap: scale.s(9) }]}>
        <View style={[styles.titleLine, { width: scale.s(58) }]} />
        <AppText testID="club-installations-title" style={[styles.pageTitle, { fontSize: scale.fs(18), lineHeight: scale.fs(22) }]}>
          Installations
        </AppText>
        <View style={[styles.titleLine, { width: scale.s(58) }]} />
      </View>
    </View>
  );
}

function OverviewBar({
  budgetLabel,
  clubMeta,
  clubName,
  crestUrl,
  facilitiesProgressLabel,
  facilitiesStars,
  maintenanceLabel,
  maintenanceNextLabel,
  netLabel,
  scale,
}: {
  budgetLabel: string;
  clubMeta: string;
  clubName: string;
  crestUrl?: string | null;
  facilitiesProgressLabel: string;
  facilitiesStars: string;
  maintenanceLabel: string;
  maintenanceNextLabel: string;
  netLabel: string;
  scale: GameScale;
}) {
  return (
    <View style={[styles.overviewBar, { minHeight: scale.s(56), paddingHorizontal: scale.s(12), paddingVertical: scale.s(6) }]}>
      <Pressable
        accessibilityLabel="Personnaliser mon club"
        accessibilityRole="button"
        onPress={() => router.push(clubCustomizeRoute)}
        style={({ pressed }) => [styles.clubHeader, pressed && styles.pressedSoft]}>
        <Crest scale={scale} title={clubName} url={crestUrl} />
        <View style={styles.clubHeaderText}>
          <AppText numberOfLines={1} style={[styles.clubName, { fontSize: scale.fs(15), lineHeight: scale.fs(18) }]}>
            {clubName}
          </AppText>
          <AppText numberOfLines={1} style={[styles.clubMeta, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
            {clubMeta}
          </AppText>
        </View>
      </Pressable>

      <View style={styles.metricDivider} />
      <MetricTile icon={WalletCards} label="Budget club" primary={budgetLabel} scale={scale} secondary={netLabel} />
      <View style={styles.metricDivider} />
      <MetricTile icon={Building2} label="Niveau installations" primary={facilitiesStars} scale={scale} secondary={facilitiesProgressLabel} star />
      <View style={styles.metricDivider} />
      <MetricTile icon={Wrench} label="Maintenance mensuelle" primary={maintenanceLabel} scale={scale} secondary={maintenanceNextLabel} />
    </View>
  );
}

function ManagerOfficeGridCard({ scale, testID }: { scale: GameScale; testID: string }) {
  return (
    <Pressable
      testID={testID}
      accessibilityLabel="Bureau de manager"
      accessibilityRole="button"
      onPress={() => router.push(managerOfficeRoute)}
      style={({ pressed }) => [
        styles.managerOfficeGridCard,
        { minHeight: scale.s(178), padding: scale.s(8) },
        pressed && styles.pressed,
      ]}>
      <View style={styles.installationTopRow}>
        <View style={[styles.installationIcon, { height: scale.s(28), width: scale.s(28) }]}>
          <Users color="#99E600" size={scale.s(16)} strokeWidth={2.7} />
        </View>
        <View style={styles.installationTitleBlock}>
          <AppText numberOfLines={2} style={[styles.installationTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
            Bureau de manager
          </AppText>
          <AppText numberOfLines={1} style={[styles.installationMetric, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
            Direction club
          </AppText>
        </View>
      </View>

      <Image
        testID="club-manager-office-image"
        resizeMode="cover"
        source={managerOfficeImage}
        style={[styles.managerOfficeImage, { height: scale.s(52) }]}
      />

      <AppText numberOfLines={2} style={[styles.installationDescription, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        Contrats, staff, objectifs et décisions du club
      </AppText>

      <View style={[styles.managerOfficeOpenPill, { minHeight: scale.s(23) }]}>
        <AppText style={[styles.managerOfficeOpenText, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>Ouvrir le bureau</AppText>
      </View>
    </Pressable>
  );
}

function InstallationButton({ data, scale }: { data: InstallationButtonData; scale: GameScale }) {
  const Icon = data.icon;

  return (
    <View
      testID={`club-installation-card-${data.id}`}
      style={[styles.installationButton, { minHeight: scale.s(178), padding: scale.s(8) }]}>
      <View style={styles.installationTopRow}>
        <View style={[styles.installationIcon, { height: scale.s(28), width: scale.s(28) }]}>
          <Icon color="#99E600" size={scale.s(16)} strokeWidth={2.7} />
        </View>
        <View style={styles.installationTitleBlock}>
          <AppText numberOfLines={2} style={[styles.installationTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
            {data.title}
          </AppText>
          <AppText numberOfLines={1} style={[styles.installationMetric, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
            {data.metric}
          </AppText>
        </View>
        <View style={styles.levelPill}>
          <AppText style={[styles.levelText, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>Niv. {data.level}</AppText>
        </View>
      </View>

      <AppText numberOfLines={1} style={[styles.installationDescription, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {data.description}
      </AppText>

      <View
        testID={`club-installation-stats-${data.id}-first-${data.stats[0]?.id ?? 'none'}`}
        style={[styles.installationStats, { gap: scale.s(4) }]}>
        {data.stats.map((stat) => (
          <InstallationStat installationId={data.id} key={stat.id} scale={scale} stat={stat} />
        ))}
      </View>

      <Pressable
        accessibilityLabel={`Améliorer ${data.title}`}
        accessibilityRole="button"
        onPress={() => router.push(installationRoute(data.id))}
        style={({ pressed }) => [
          styles.improveButton,
          { minHeight: scale.s(23), paddingHorizontal: scale.s(8) },
          pressed && styles.pressedSoft,
        ]}>
        <Wrench color="#0A2408" size={scale.s(12)} strokeWidth={3} />
        <AppText style={[styles.improveButtonText, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>Améliorer</AppText>
      </Pressable>
    </View>
  );
}

function InstallationStat({
  installationId,
  scale,
  stat,
}: {
  installationId: InstallationId;
  scale: GameScale;
  stat: InstallationStatData;
}) {
  const progress = `${Math.max(6, Math.min(100, stat.progress))}%` as `${number}%`;

  return (
    <View testID={`club-installation-stat-row-${installationId}-${stat.id}`} style={styles.installationStatRow}>
      <View style={styles.installationStatTextRow}>
        <AppText numberOfLines={1} style={[styles.installationStatLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          {stat.label}
        </AppText>
        <AppText numberOfLines={1} style={[styles.installationStatValue, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          {stat.value}
        </AppText>
      </View>
      <View
        testID={`club-installation-stat-bar-${installationId}-${stat.id}`}
        style={[styles.installationStatTrack, { height: scale.s(4) }]}>
        <View style={[styles.installationStatFill, { width: progress }]} />
      </View>
    </View>
  );
}

function MetricTile({
  icon: Icon,
  label,
  primary,
  scale,
  secondary,
  star,
}: {
  icon: ClubIcon;
  label: string;
  primary: string;
  scale: GameScale;
  secondary: string;
  star?: boolean;
}) {
  return (
    <View style={styles.metricTile}>
      <View style={[styles.metricIcon, { height: scale.s(27), width: scale.s(27) }]}>
        <Icon color={star ? '#F9C840' : '#99E600'} size={scale.s(16)} strokeWidth={2.6} />
      </View>
      <View style={styles.metricText}>
        <AppText numberOfLines={1} style={[styles.metricLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>{label}</AppText>
        <AppText numberOfLines={1} style={[star ? styles.metricStars : styles.metricPrimary, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>{primary}</AppText>
        <AppText numberOfLines={1} style={[styles.metricSecondary, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>{secondary}</AppText>
      </View>
    </View>
  );
}

function Crest({ scale, title, url }: { scale: GameScale; title: string; url?: string | null }) {
  return (
    <ClubAssetImage
      fallback={(
        <>
          <AppText numberOfLines={1} style={[styles.crestTop, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>{title.split(' ')[0]}</AppText>
          <Shield color="#5DB4FF" size={scale.s(15)} strokeWidth={2.5} />
          <AppText style={[styles.crestBottom, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>FC</AppText>
        </>
      )}
      size={scale.s(44)}
      style={[styles.crest, { width: scale.s(38) }]}
      testID="club-tab-crest-image"
      url={url}
    />
  );
}

function buildClubMeta(club: Club | null | undefined) {
  const foundedLabel = club?.foundedAt ? `Fondé le ${formatDateShort(club.foundedAt)}` : 'Fondation inconnue';
  const divisionLabel = club?.divisionName ?? (club?.wilaya ? `Ligue Wilaya ${club.wilaya}` : 'Championnat inconnu');

  return `${foundedLabel} • ${divisionLabel}`;
}

function formatNextMonthlyMaintenanceDate(nowMs = Date.now()) {
  const date = new Date(nowMs);
  const nextDate = new Date(date);
  if (date.getDate() > 15) {
    nextDate.setMonth(nextDate.getMonth() + 1);
  }
  nextDate.setDate(15);

  return formatDateShort(nextDate.toISOString());
}

function formatDateShort(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '--/--/----';
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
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
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,8,18,0.23)' },
  background: { flex: 1 },
  brandArea: { alignItems: 'center', flexShrink: 0, justifyContent: 'center' },
  brandLogo: { alignItems: 'center', flexDirection: 'row', marginTop: -1 },
  buttonGrid: { alignSelf: 'stretch', flexDirection: 'row', flexShrink: 0, flexWrap: 'nowrap', minHeight: 0, width: '100%' },
  clubHeader: { alignItems: 'center', flex: 1.85, flexDirection: 'row', gap: 10, minWidth: 0 },
  clubHeaderText: { flex: 1, minWidth: 0 },
  clubMeta: { color: '#C8D3DF', fontWeight: '700' },
  clubName: { color: '#FFFFFF', fontWeight: '900' },
  content: { flex: 1, height: '100%', overflow: 'hidden', width: '100%' },
  crest: { alignItems: 'center', backgroundColor: 'rgba(4,28,50,0.9)', borderColor: '#DE9A34', borderRadius: 8, borderWidth: 1.5, justifyContent: 'center' },
  crestBottom: { color: '#5DB4FF', fontWeight: '900', marginTop: -1 },
  crestTop: { color: '#FFFFFF', fontWeight: '900', textTransform: 'uppercase' },
  disabled: { opacity: 0.48 },
  generatedBoostButton: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.78)', borderColor: 'rgba(153,230,0,0.48)', borderRadius: 6, borderWidth: 1, flex: 1, flexDirection: 'row', gap: 4, minWidth: 0 },
  generatedBoostIconImage: { borderRadius: 4 },
  generatedBoostLabel: { color: '#EAF3FF', flex: 1, fontWeight: '900' },
  generatedBoostsBar: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: 'rgba(4,20,34,0.86)', borderColor: 'rgba(145,185,225,0.32)', borderRadius: 8, borderWidth: 1, flexDirection: 'row', flexShrink: 0 },
  generatedBoostsList: { flex: 1, flexDirection: 'row', minWidth: 0 },
  generatedBoostsTitle: { color: '#AFC0D0', fontWeight: '900', textTransform: 'uppercase' },
  generatedBoostValue: { color: '#99E600', fontWeight: '900' },
  improveButton: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: '#99E600', borderColor: 'rgba(226,255,189,0.7)', borderRadius: 6, borderWidth: 1, flexDirection: 'row', gap: 5, justifyContent: 'center' },
  improveButtonText: { color: '#0A2408', fontWeight: '900', textTransform: 'uppercase' },
  installationButton: { backgroundColor: 'rgba(4,20,34,0.9)', borderColor: 'rgba(153,230,0,0.56)', borderRadius: 8, borderWidth: 1, flex: 1, gap: 6, justifyContent: 'space-between', minWidth: 0 },
  installationDescription: { color: '#AFC0D0', fontWeight: '700' },
  installationIcon: { alignItems: 'center', backgroundColor: 'rgba(153,230,0,0.1)', borderColor: 'rgba(153,230,0,0.36)', borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  installationMetric: { color: '#99E600', fontWeight: '900' },
  installationStatFill: { backgroundColor: '#99E600', borderRadius: 999, height: '100%' },
  installationStatLabel: { color: '#DCE8F6', flex: 1, fontWeight: '800' },
  installationStatRow: { gap: 2 },
  installationStats: { flexShrink: 0 },
  installationStatTextRow: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  installationStatTrack: { backgroundColor: 'rgba(145,185,225,0.24)', borderRadius: 999, overflow: 'hidden', width: '100%' },
  installationStatValue: { color: '#99E600', fontWeight: '900', textAlign: 'right' },
  installationTitle: { color: '#FFFFFF', fontWeight: '900' },
  installationTitleBlock: { flex: 1, minWidth: 0 },
  installationTopRow: { alignItems: 'center', flexDirection: 'row', gap: 7 },
  levelPill: { backgroundColor: 'rgba(49,96,0,0.75)', borderColor: '#74B900', borderRadius: 5, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2 },
  levelText: { color: '#99E600', fontWeight: '900' },
  loadingPanel: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  logoDz: { color: '#FFFFFF', fontStyle: 'italic', fontWeight: '900', textShadowColor: 'rgba(255,255,255,0.5)', textShadowRadius: 5 },
  logoFootball: { color: '#FFFFFF', fontStyle: 'italic', fontWeight: '900', marginBottom: -3 },
  logoSide: { marginLeft: 3 },
  logoYear: { color: '#99E600', fontWeight: '900' },
  managerOfficeGridCard: { backgroundColor: 'rgba(4,20,34,0.92)', borderColor: 'rgba(153,230,0,0.58)', borderRadius: 8, borderWidth: 1, flex: 1, gap: 6, justifyContent: 'space-between', minWidth: 0 },
  managerOfficeImage: { alignSelf: 'stretch', backgroundColor: 'rgba(10,28,44,0.96)', borderColor: 'rgba(145,185,225,0.34)', borderRadius: 7, borderWidth: 1, flexShrink: 0, overflow: 'hidden', width: '100%' },
  managerOfficeOpenPill: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: 'rgba(153,230,0,0.16)', borderColor: 'rgba(153,230,0,0.55)', borderRadius: 6, borderWidth: 1, justifyContent: 'center' },
  managerOfficeOpenText: { color: '#99E600', fontWeight: '900', textTransform: 'uppercase' },
  metricDivider: { backgroundColor: 'rgba(215,220,224,0.38)', height: '72%', width: 1 },
  metricIcon: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.78)', borderColor: 'rgba(170,190,205,0.42)', borderRadius: 7, borderWidth: 1, justifyContent: 'center' },
  metricLabel: { color: '#C8D3DF', fontWeight: '700' },
  metricPrimary: { color: '#99E600', fontWeight: '900' },
  metricSecondary: { color: '#99E600', fontWeight: '800' },
  metricStars: { color: '#FFB600', fontWeight: '900' },
  metricText: { flex: 1, minWidth: 0 },
  metricTile: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 7, minWidth: 0 },
  notificationDot: { backgroundColor: '#99E600', borderColor: '#DDFBCB', borderRadius: 999, borderWidth: 1, position: 'absolute', right: 7, top: 4 },
  overviewBar: { alignItems: 'center', backgroundColor: 'rgba(4,20,34,0.92)', borderColor: 'rgba(190,205,215,0.52)', borderRadius: 8, borderWidth: 1, flexDirection: 'row', flexShrink: 0, gap: 10 },
  pageTitle: { color: '#FFFFFF', fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 4 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  pressedSoft: { opacity: 0.72 },
  roundButton: { alignItems: 'center', backgroundColor: 'rgba(4,20,34,0.72)', borderColor: 'rgba(220,235,255,0.56)', borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  screen: { flex: 1, overflow: 'hidden' },
  sectionHeader: { alignItems: 'baseline', flexDirection: 'row', gap: 10 },
  sectionHint: { color: '#AFC0D0', flex: 1, fontWeight: '700' },
  sectionTitle: { color: '#FFFFFF', fontWeight: '900' },
  titleLine: { backgroundColor: '#99E600', height: 1, opacity: 0.85 },
  titleRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginTop: -2 },
  topControls: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', position: 'absolute', zIndex: 3 },
});
