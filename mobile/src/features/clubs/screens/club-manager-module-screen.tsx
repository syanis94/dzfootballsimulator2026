import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CircleDollarSign,
  Calculator,
  ChevronDown,
  Handshake,
  FileSignature,
  Footprints,
  Mail,
  Medal,
  Minus,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Smile,
  Sparkles,
  Search,
  SlidersHorizontal,
  Target,
  Ticket,
  TrendingUp,
  Trophy,
  UserPlus,
  UsersRound,
  WalletCards,
  Wrench,
  X,
  Zap,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Alert, Image, ImageBackground, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClubAssetImage } from '@/features/clubs/components/club-asset-image';
import { getMyClub, type Club } from '@/features/clubs/api/clubs-api';
import { getMySeason, type MySeason } from '@/features/competitions/api/competitions-api';
import { getMyClubFacilities, type FacilitiesOffice } from '@/features/facilities/api/facilities-api';
import {
  chooseFinanceSponsor,
  getMyClubFinance,
  updateFinanceMatchBonuses,
  updateFinanceTicketSettings,
  type FinanceMatchBonuses,
  type FinanceOffice,
  type FinanceSponsorOffer,
  type FinanceTicketSettings,
} from '@/features/finances/api/finances-api';
import {
  emptyManagerInbox,
  getManagerInbox,
  markManagerInboxRead,
  respondToManagerInboxMessage,
  type ManagerInbox,
  type ManagerInboxCategory,
  type ManagerInboxItem,
  type ManagerInboxResponseAction,
} from '@/features/notifications/manager-inbox-api';
import { getMySquad, type MySquad, type SquadPlayer } from '@/features/squad/api/squad-api';
import { getMyClubTrophies, type TrophyItem, type TrophyOffice } from '@/features/trophies/api/trophies-api';
import {
  createTransferNegotiation,
  getTransferMarket,
  listTransferNegotiations,
  respondTransferNegotiationAsSeller,
  sendTransferNegotiationOffer,
  type TransferMarketOffice,
  type TransferMarketPlayer,
  type TransferMarketSourceFilter,
  type TransferNegotiationRole,
  type TransferNegotiationTerms,
  type TransferNegotiationView,
  type TransferPlayerPosition,
} from '@/features/transfers/api/transfers-api';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';
import { GAME_TAB_BAR_RESERVED_SPACE } from '@/shared/navigation/tab-bar-metrics';

const backgroundImage = require('../../../../assets/backgroundnologo.png');
const sponsorLogoSources = {
  CIVITAF: require('../../../../assets/sponsors/civitaf.png'),
  MOBILIZ: require('../../../../assets/sponsors/mobiliz.png'),
  SONATRAK: require('../../../../assets/sponsors/sontrak.png'),
} as const;
const trophyImageSources: Record<string, number> = {
  'champion-national-1': require('../../../../assets/trophies/champion-national-1.png'),
  'champion-national-2': require('../../../../assets/trophies/champion-national-2.png'),
  'champion-national-3': require('../../../../assets/trophies/champion-national-3.png'),
  'champion-regional': require('../../../../assets/trophies/champion-regional.png'),
  'champion-sector': require('../../../../assets/trophies/champion-sector.png'),
  'champion-wilaya': require('../../../../assets/trophies/champion-wilaya.png'),
  'cup-algeria': require('../../../../assets/trophies/cup-algeria.png'),
  'cup-centre': require('../../../../assets/trophies/cup-centre.png'),
  'cup-east': require('../../../../assets/trophies/cup-east.png'),
  'cup-regional': require('../../../../assets/trophies/cup-regional.png'),
  'cup-south': require('../../../../assets/trophies/cup-south.png'),
  'cup-west': require('../../../../assets/trophies/cup-west.png'),
  'cup-wilaya': require('../../../../assets/trophies/cup-wilaya.png'),
};
const fallbackTrophyCatalog: TrophyItem[] = [
  { assetKey: 'champion-wilaya', category: 'CHAMPIONSHIP', count: 0, label: 'Champion Wilaya', order: 10, type: 'CHAMPION_WILAYA' },
  { assetKey: 'champion-sector', category: 'CHAMPIONSHIP', count: 0, label: 'Champion Secteur', order: 20, type: 'CHAMPION_SECTOR' },
  { assetKey: 'champion-regional', category: 'CHAMPIONSHIP', count: 0, label: 'Champion Régional', order: 30, type: 'CHAMPION_REGIONAL' },
  { assetKey: 'champion-national-3', category: 'CHAMPIONSHIP', count: 0, label: 'Champion Nationale 3', order: 40, type: 'CHAMPION_NATIONAL_3' },
  { assetKey: 'champion-national-2', category: 'CHAMPIONSHIP', count: 0, label: 'Champion Nationale 2', order: 50, type: 'CHAMPION_NATIONAL_2' },
  { assetKey: 'champion-national-1', category: 'CHAMPIONSHIP', count: 0, label: 'Champion Nationale 1', order: 60, type: 'CHAMPION_NATIONAL_1' },
  { assetKey: 'cup-wilaya', category: 'CUP', count: 0, label: 'Coupe Wilaya', order: 110, type: 'CUP_WILAYA' },
  { assetKey: 'cup-regional', category: 'CUP', count: 0, label: 'Coupe Régionale', order: 120, type: 'CUP_REGIONAL' },
  { assetKey: 'cup-centre', category: 'CUP', count: 0, label: 'Coupe Centre', order: 130, type: 'CUP_CENTRE' },
  { assetKey: 'cup-east', category: 'CUP', count: 0, label: 'Coupe Est', order: 140, type: 'CUP_EAST' },
  { assetKey: 'cup-west', category: 'CUP', count: 0, label: 'Coupe Ouest', order: 150, type: 'CUP_WEST' },
  { assetKey: 'cup-south', category: 'CUP', count: 0, label: 'Coupe Sud', order: 160, type: 'CUP_SOUTH' },
  { assetKey: 'cup-algeria', category: 'CUP', count: 0, label: "Coupe d'Algérie", order: 170, type: 'CUP_ALGERIA' },
];

type ManagerModuleKind = 'achievements' | 'contracts' | 'finance' | 'mail' | 'statistics' | 'transfers' | 'trophies';
type ModuleIcon = typeof Mail;

type ModuleConfig = {
  accent: string;
  description: string;
  eyebrow: string;
  icon: ModuleIcon;
  kind: ManagerModuleKind;
  title: string;
};

type Metric = {
  detail?: string;
  label: string;
  tone?: string;
  value: string;
};

type DetailRow = {
  detail?: string;
  label: string;
  mail?: ManagerInboxItem;
  tone?: string;
  value: string;
};

type DetailSection = {
  rows: DetailRow[];
  title: string;
};

type ModuleData = {
  club: Club | null;
  facilities: FacilitiesOffice | null;
  finance: FinanceOffice | null;
  inbox: ManagerInbox | null;
  season: MySeason | null;
  squad: MySquad | null;
  transferMarket: TransferMarketOffice | null;
  trophies: TrophyOffice | null;
};

const moduleConfigs: Record<ManagerModuleKind, ModuleConfig> = {
  achievements: {
    accent: '#B7A4FF',
    description: 'Défis, jalons et progression de carrière manager.',
    eyebrow: 'Objectifs',
    icon: Medal,
    kind: 'achievements',
    title: 'Réalisations',
  },
  contracts: {
    accent: '#FF9F6E',
    description: 'Offres envoyées, offres reçues, renouvellements et historique des dossiers.',
    eyebrow: 'Négociations',
    icon: Handshake,
    kind: 'contracts',
    title: 'Négociations',
  },
  finance: {
    accent: '#99E600',
    description: 'Budget, revenus, dépenses, sponsors, primes et billetterie.',
    eyebrow: 'Administration',
    icon: CircleDollarSign,
    kind: 'finance',
    title: 'Finance',
  },
  mail: {
    accent: '#63D6FF',
    description: 'Messages de ligue, actualités du club, alertes et prochains dossiers.',
    eyebrow: 'Communication',
    icon: Mail,
    kind: 'mail',
    title: 'Messagerie',
  },
  statistics: {
    accent: '#78F0D6',
    description: 'Lecture complète de la saison, de l’effectif, des finances et des installations.',
    eyebrow: 'Analyse',
    icon: BarChart3,
    kind: 'statistics',
    title: 'Statistiques',
  },
  transfers: {
    accent: '#F9C840',
    description: 'Budget recrutement, postes prioritaires, cibles et règles de négociation.',
    eyebrow: 'Marché',
    icon: UsersRound,
    kind: 'transfers',
    title: 'Transfert et recrutement',
  },
  trophies: {
    accent: '#EACB76',
    description: 'Palmarès, objectifs de coupe, championnat et ambitions de saison.',
    eyebrow: 'Palmarès',
    icon: Trophy,
    kind: 'trophies',
    title: 'Trophées',
  },
};

export function ClubManagerMailScreen() {
  return <ManagerModuleScreen kind="mail" />;
}

export function ClubManagerFinanceScreen() {
  return <ManagerModuleScreen kind="finance" />;
}

export function ClubManagerTransfersScreen() {
  return <ManagerModuleScreen kind="transfers" />;
}

export function ClubManagerContractsScreen() {
  return <ManagerModuleScreen kind="contracts" />;
}

export function ClubManagerTrophiesScreen() {
  return <ManagerModuleScreen kind="trophies" />;
}

export function ClubManagerAchievementsScreen() {
  return <ManagerModuleScreen kind="achievements" />;
}

export function ClubManagerStatisticsScreen() {
  return <ManagerModuleScreen kind="statistics" />;
}

function ManagerModuleScreen({ kind }: { kind: ManagerModuleKind }) {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ playerId?: string }>();
  const markingInboxReadRef = useRef(false);
  const [selectedMail, setSelectedMail] = useState<ManagerInboxItem | null>(null);
  const [respondingMailId, setRespondingMailId] = useState<string | null>(null);
  const config = moduleConfigs[kind];
  const clubQuery = useQuery({
    queryFn: getMyClub,
    queryKey: ['my-club'],
  });
  const financeQuery = useQuery({
    enabled: needsFinance(kind),
    queryFn: getMyClubFinance,
    queryKey: ['my-club-finance'],
  });
  const chooseSponsorMutation = useMutation({
    mutationFn: chooseFinanceSponsor,
    onSuccess: (response) => {
      queryClient.setQueryData(['my-club-finance'], response);
    },
  });
  const updateTicketsMutation = useMutation({
    mutationFn: updateFinanceTicketSettings,
    onSuccess: (response) => {
      queryClient.setQueryData(['my-club-finance'], response);
    },
  });
  const updateBonusesMutation = useMutation({
    mutationFn: updateFinanceMatchBonuses,
    onSuccess: (response) => {
      queryClient.setQueryData(['my-club-finance'], response);
    },
  });
  const squadQuery = useQuery({
    enabled: needsSquad(kind),
    queryFn: getMySquad,
    queryKey: ['my-squad'],
  });
  const seasonQuery = useQuery({
    enabled: needsSeason(kind),
    queryFn: getMySeason,
    queryKey: ['my-season'],
  });
  const facilitiesQuery = useQuery({
    enabled: needsFacilities(kind),
    queryFn: getMyClubFacilities,
    queryKey: ['my-club-facilities'],
  });
  const trophiesQuery = useQuery({
    enabled: needsTrophies(kind),
    queryFn: getMyClubTrophies,
    queryKey: ['my-club-trophies'],
  });
  const transferMarketQuery = useQuery({
    enabled: kind === 'transfers',
    queryFn: getTransferMarket,
    queryKey: ['transfer-market'],
  });
  const inboxQuery = useQuery({
    enabled: kind === 'mail',
    queryFn: getManagerInbox,
    queryKey: ['manager-inbox'],
  });
  useEffect(() => {
    if (kind !== 'mail' || !inboxQuery.data?.inbox) {
      return;
    }

    const unreadIds = inboxQuery.data.inbox.items
      .filter((item) => !item.readAt)
      .map((item) => item.id);

    if (unreadIds.length === 0 || markingInboxReadRef.current) {
      return;
    }

    let cancelled = false;
    markingInboxReadRef.current = true;

    void markManagerInboxRead({ messageIds: unreadIds })
      .then((nextInbox) => {
        if (!cancelled) {
          queryClient.setQueryData(['manager-inbox'], nextInbox);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        markingInboxReadRef.current = false;
      });

    return () => {
      cancelled = true;
    };
  }, [inboxQuery.data?.inbox, kind, queryClient]);
  const content = buildModuleContent(kind, {
    club: clubQuery.data?.club ?? null,
    facilities: facilitiesQuery.data?.facilities ?? null,
    finance: financeQuery.data?.finance ?? null,
    inbox: inboxQuery.data?.inbox ?? null,
    season: seasonQuery.data ?? null,
    squad: squadQuery.data ?? null,
    transferMarket: transferMarketQuery.data?.transferMarket ?? null,
    trophies: trophiesQuery.data?.trophies ?? null,
  });
  const handleRespondToMail = (messageId: string, action: ManagerInboxResponseAction) => {
    setRespondingMailId(messageId);
    void respondToManagerInboxMessage({ action, messageId })
      .then((nextInbox) => {
        queryClient.setQueryData(['manager-inbox'], nextInbox);
        setSelectedMail(null);
      })
      .catch(() => undefined)
      .finally(() => setRespondingMailId(null));
  };
  const handleNavigateFromMail = (item: ManagerInboxItem) => {
    void respondToManagerInboxMessage({ action: 'ARCHIVE', messageId: item.id })
      .then((nextInbox) => {
        queryClient.setQueryData(['manager-inbox'], nextInbox);
      })
      .catch(() => undefined);
    setSelectedMail(null);
    if (item.category === 'PRESS') {
      router.push('/(tabs)/match');
    } else if (isTransferNegotiationInboxItem(item)) {
      invalidateTransferNegotiationQueries(queryClient);
      router.push('/club/manager-office/transfers');
    } else if (isFinanceInboxItem(item)) {
      router.push('/club/manager-office/finance');
    }
  };

  return (
    <ImageBackground resizeMode="cover" source={backgroundImage} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={['top','left','right']} style={[styles.screen, { paddingBottom: GAME_TAB_BAR_RESERVED_SPACE }]}>
        <View style={[styles.content, { gap: scale.s(8), paddingHorizontal: scale.sx(34), paddingTop: scale.sy(8) }]}>
          <ManagerHeader config={config} scale={scale} />

          {kind === 'transfers' || kind === 'contracts' ? null : (
            <View style={[styles.heroPanel, { borderColor: config.accent, minHeight: scale.s(70), padding: scale.s(10) }]}>
              <View style={[styles.heroIcon, { borderColor: config.accent, height: scale.s(42), width: scale.s(42) }]}>
                <config.icon color={config.accent} size={scale.s(23)} strokeWidth={2.8} />
              </View>
              <View style={styles.heroText}>
                <AppText style={[styles.eyebrow, { color: config.accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                  {config.eyebrow}
                </AppText>
                <AppText numberOfLines={1} style={[styles.heroTitle, { fontSize: scale.fs(20), lineHeight: scale.fs(24) }]}>
                  {config.title}
                </AppText>
                <AppText numberOfLines={2} style={[styles.heroDescription, { fontSize: scale.fs(8), lineHeight: scale.fs(11) }]}>
                  {config.description}
                </AppText>
              </View>
              <View style={[styles.clubChip, { borderColor: config.accent, paddingHorizontal: scale.s(9), paddingVertical: scale.s(5) }]}>
                <AppText numberOfLines={1} style={[styles.clubChipText, { color: config.accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                  {content.clubName}
                </AppText>
              </View>
            </View>
          )}

          {kind === 'finance' ? (
            <FinanceDashboard
              accent={config.accent}
              club={clubQuery.data?.club ?? null}
              finance={financeQuery.data?.finance ?? null}
              facilities={facilitiesQuery.data?.facilities ?? null}
              onChooseSponsor={(sponsorId) => chooseSponsorMutation.mutate(sponsorId)}
              onSaveBonuses={(draft) => updateBonusesMutation.mutate(draft)}
              onSaveTickets={(draft) => updateTicketsMutation.mutate(draft)}
              pendingBonusSave={updateBonusesMutation.isPending}
              pendingSponsorId={chooseSponsorMutation.isPending ? chooseSponsorMutation.variables ?? null : null}
              pendingTicketSave={updateTicketsMutation.isPending}
              scale={scale}
              sponsorError={chooseSponsorMutation.error instanceof Error ? chooseSponsorMutation.error.message : null}
            />
          ) : kind === 'achievements' ? (
            <AchievementsDashboard
              accent={config.accent}
              club={clubQuery.data?.club ?? null}
              facilities={facilitiesQuery.data?.facilities ?? null}
              finance={financeQuery.data?.finance ?? null}
              scale={scale}
              season={seasonQuery.data ?? null}
              squad={squadQuery.data ?? null}
              trophies={trophiesQuery.data?.trophies ?? null}
            />
          ) : kind === 'trophies' ? (
            <TrophiesDashboard
              accent={config.accent}
              club={clubQuery.data?.club ?? null}
              scale={scale}
              trophies={trophiesQuery.data?.trophies ?? null}
            />
          ) : kind === 'statistics' ? (
            <StatisticsDashboard
              accent={config.accent}
              club={clubQuery.data?.club ?? null}
              facilities={facilitiesQuery.data?.facilities ?? null}
              finance={financeQuery.data?.finance ?? null}
              scale={scale}
              season={seasonQuery.data ?? null}
              squad={squadQuery.data ?? null}
            />
          ) : kind === 'contracts' ? (
            <ContractNegotiationDashboard
              accent={config.accent}
              club={clubQuery.data?.club ?? null}
              finance={financeQuery.data?.finance ?? null}
              requestedPlayerId={typeof params.playerId === 'string' ? params.playerId : null}
              scale={scale}
              season={seasonQuery.data ?? null}
              squad={squadQuery.data ?? null}
            />
          ) : kind === 'transfers' ? (
            <TransferMarketDashboard
              accent={config.accent}
              club={clubQuery.data?.club ?? null}
              finance={financeQuery.data?.finance ?? null}
              scale={scale}
              squad={squadQuery.data ?? null}
              transferMarket={transferMarketQuery.data?.transferMarket ?? null}
            />
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.scroll}
              contentContainerStyle={[styles.scrollContent, { gap: scale.s(8), paddingBottom: scale.s(10) }]}>
              <View style={[styles.metricGrid, { gap: scale.s(7) }]}>
                {content.metrics.map((metric) => (
                  <MetricCard key={metric.label} accent={config.accent} metric={metric} scale={scale} />
                ))}
              </View>

              <View style={[styles.sectionGrid, { gap: scale.s(8) }]}>
                {content.sections.map((section) => (
                  <DetailSectionCard
                    accent={config.accent}
                    key={section.title}
                    onMailOpen={kind === 'mail' ? setSelectedMail : undefined}
                    scale={scale}
                    section={section}
                  />
                ))}
              </View>
            </ScrollView>
          )}
          {kind === 'mail' ? (
            <InboxMessageModal
              item={selectedMail}
              onClose={() => setSelectedMail(null)}
              onNavigate={handleNavigateFromMail}
              onRespond={handleRespondToMail}
              responding={Boolean(selectedMail && respondingMailId === selectedMail.id)}
              scale={scale}
            />
          ) : null}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function ManagerHeader({ config, scale }: { config: ModuleConfig; scale: GameScale }) {
  return (
    <View style={[styles.header, { minHeight: scale.s(36) }]}>
      <Pressable
        accessibilityLabel="Retour au bureau manager"
        accessibilityRole="button"
        onPress={() => router.back()}
        style={({ pressed }) => [
          styles.backButton,
          { height: scale.s(32), width: scale.s(32) },
          pressed && styles.pressedSoft,
        ]}>
        <ArrowLeft color="#EAF3FF" size={scale.s(16)} strokeWidth={2.8} />
      </Pressable>
      <View style={styles.headerText}>
        <AppText style={[styles.headerEyebrow, { color: config.accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          Bureau manager
        </AppText>
        <AppText numberOfLines={1} style={[styles.headerTitle, { fontSize: scale.fs(15), lineHeight: scale.fs(18) }]}>
          {config.title}
        </AppText>
      </View>
    </View>
  );
}

function MetricCard({ accent, metric, scale }: { accent: string; metric: Metric; scale: GameScale }) {
  return (
    <View style={[styles.metricCard, { borderColor: accent, minHeight: scale.s(56), padding: scale.s(8) }]}>
      <AppText numberOfLines={1} style={[styles.metricLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {metric.label}
      </AppText>
      <AppText numberOfLines={1} style={[styles.metricValue, { color: metric.tone ?? accent, fontSize: scale.fs(14), lineHeight: scale.fs(17) }]}>
        {metric.value}
      </AppText>
      {metric.detail ? (
        <AppText numberOfLines={1} style={[styles.metricDetail, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          {metric.detail}
        </AppText>
      ) : null}
    </View>
  );
}

function DetailSectionCard({
  accent,
  onMailOpen,
  scale,
  section,
}: {
  accent: string;
  onMailOpen?: (item: ManagerInboxItem) => void;
  scale: GameScale;
  section: DetailSection;
}) {
  return (
    <View style={[styles.sectionCard, { minHeight: scale.s(110), padding: scale.s(8) }]}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionMark, { backgroundColor: accent }]} />
        <AppText numberOfLines={1} style={[styles.sectionTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
          {section.title}
        </AppText>
      </View>
      <View style={[styles.rowList, { gap: scale.s(5) }]}>
        {section.rows.map((row, index) => {
          const rowKey = `${section.title}-${row.mail?.id ?? row.mail?.fingerprint ?? `${row.label}-${row.value}`}-${index}`;
          const rowContent = (
            <>
              <View style={styles.detailText}>
                <AppText numberOfLines={1} style={[styles.detailLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                  {row.label}
                </AppText>
                {row.detail ? (
                  <AppText numberOfLines={1} style={[styles.detailSub, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                    {row.detail}
                  </AppText>
                ) : null}
              </View>
              <AppText numberOfLines={1} style={[styles.detailValue, { color: row.tone ?? accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                {row.value}
              </AppText>
            </>
          );

          if (row.mail && onMailOpen) {
            return (
              <Pressable
                accessibilityLabel={`Ouvrir mail ${row.label}`}
                accessibilityRole="button"
                key={rowKey}
                onPress={() => onMailOpen(row.mail!)}
                style={({ pressed }) => [
                  styles.detailRow,
                  styles.detailRowPressable,
                  pressed && styles.pressedSoft,
                ]}>
                {rowContent}
              </Pressable>
            );
          }

          return (
            <View key={rowKey} style={styles.detailRow}>
              {rowContent}
            </View>
          );
        })}
      </View>
    </View>
  );
}

type AchievementStatus = 'IN_PROGRESS' | 'LOCKED' | 'TRACKING' | 'UNLOCKED';
type AchievementCategory = {
  icon: ModuleIcon;
  id: string;
  items: AchievementItem[];
  title: string;
};
type AchievementItem = {
  description: string;
  id: string;
  progress: number;
  progressLabel: string;
  status: AchievementStatus;
  target: number;
  title: string;
};

function AchievementsDashboard({
  accent,
  club,
  facilities,
  finance,
  scale,
  season,
  squad,
  trophies,
}: {
  accent: string;
  club: Club | null;
  facilities: FacilitiesOffice | null;
  finance: FinanceOffice | null;
  scale: GameScale;
  season: MySeason | null;
  squad: MySquad | null;
  trophies: TrophyOffice | null;
}) {
  const categories = buildAchievementCatalog({
    club,
    facilities,
    finance,
    inbox: null,
    season,
    squad,
    transferMarket: null,
    trophies,
  });
  const items = categories.flatMap((category) => category.items);
  const unlocked = items.filter((item) => item.status === 'UNLOCKED').length;
  const inProgress = items.filter((item) => item.status === 'IN_PROGRESS').length;

  return (
    <ScrollView
      contentContainerStyle={[styles.achievementScrollContent, { gap: scale.s(8), paddingBottom: scale.s(12) }]}
      showsVerticalScrollIndicator={false}
      style={styles.scroll}
      testID="achievements-dashboard">
      <View style={[styles.metricGrid, { gap: scale.s(7) }]}>
        <MetricCard accent={accent} metric={{ detail: 'jalons validés', label: 'Débloquées', value: String(unlocked) }} scale={scale} />
        <MetricCard accent={accent} metric={{ detail: 'objectifs proches', label: 'En cours', value: String(inProgress) }} scale={scale} />
        <MetricCard accent={accent} metric={{ detail: 'catalogue manager', label: 'Total', value: String(items.length) }} scale={scale} />
      </View>

      <View style={[styles.achievementCategoryGrid, { gap: scale.s(8) }]}>
        {categories.map((category) => (
          <AchievementCategoryCard accent={accent} category={category} key={category.id} scale={scale} />
        ))}
      </View>
    </ScrollView>
  );
}

function AchievementCategoryCard({
  accent,
  category,
  scale,
}: {
  accent: string;
  category: AchievementCategory;
  scale: GameScale;
}) {
  const Icon = category.icon;
  const unlocked = category.items.filter((item) => item.status === 'UNLOCKED').length;

  return (
    <View style={[styles.achievementCategoryCard, { minHeight: scale.s(148), padding: scale.s(8) }]}>
      <View style={styles.achievementCategoryHeader}>
        <View style={[styles.achievementCategoryIcon, { borderColor: accent, height: scale.s(28), width: scale.s(28) }]}>
          <Icon color={accent} size={scale.s(15)} strokeWidth={2.7} />
        </View>
        <View style={styles.achievementCategoryTitleBlock}>
          <AppText numberOfLines={1} style={[styles.sectionTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
            {category.title}
          </AppText>
          <AppText numberOfLines={1} style={[styles.achievementCategoryMeta, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
            {unlocked}/{category.items.length} débloquées
          </AppText>
        </View>
      </View>

      <View style={[styles.achievementItemList, { gap: scale.s(6) }]}>
        {category.items.map((item) => (
          <AchievementRow accent={accent} item={item} key={item.id} scale={scale} />
        ))}
      </View>
    </View>
  );
}

function AchievementRow({ accent, item, scale }: { accent: string; item: AchievementItem; scale: GameScale }) {
  const tone = getAchievementStatusTone(item.status, accent);
  const progressRatio = item.status === 'TRACKING' ? 0 : Math.min(1, Math.max(0, item.progress / Math.max(1, item.target)));

  return (
    <View
      style={[
        styles.achievementRow,
        item.status === 'UNLOCKED' && { borderColor: accent },
        { minHeight: scale.s(50), padding: scale.s(7) },
      ]}>
      <View style={styles.achievementRowTop}>
        <View style={styles.achievementText}>
          <AppText numberOfLines={1} style={[styles.achievementTitle, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
            {item.title}
          </AppText>
          <AppText numberOfLines={1} style={[styles.achievementDescription, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
            {item.description}
          </AppText>
        </View>
        <AppText numberOfLines={1} style={[styles.achievementStatus, { color: tone, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          {getAchievementStatusLabel(item.status)}
        </AppText>
      </View>
      <View style={styles.achievementProgressRow}>
        <View style={styles.achievementProgressTrack}>
          <View style={[styles.achievementProgressFill, { backgroundColor: tone, width: `${Math.round(progressRatio * 100)}%` }]} />
        </View>
        <AppText numberOfLines={1} style={[styles.achievementProgressText, { color: tone, fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
          {item.progressLabel}
        </AppText>
      </View>
    </View>
  );
}

function TrophiesDashboard({
  accent,
  club,
  scale,
  trophies,
}: {
  accent: string;
  club: Club | null;
  scale: GameScale;
  trophies: TrophyOffice | null;
}) {
  const office = trophies ?? buildFallbackTrophyOffice(club);
  const trophyItems = filterTrophyItemsForClubZone(office.trophies, {
    regionName: office.club.regionName,
    sector: office.club.sector,
    wilayaName: office.club.wilayaName ?? club?.wilaya ?? null,
  });
  const championships = trophyItems
    .filter((item) => item.category === 'CHAMPIONSHIP')
    .sort((left, right) => left.order - right.order);
  const cups = trophyItems
    .filter((item) => item.category === 'CUP')
    .sort((left, right) => left.order - right.order);

  return (
    <ScrollView
      contentContainerStyle={[styles.trophyScrollContent, { gap: scale.s(8), paddingBottom: scale.s(12) }]}
      showsVerticalScrollIndicator={false}
      style={styles.scroll}
      testID="trophies-dashboard">
      <View style={[styles.metricGrid, { gap: scale.s(7) }]}>
        <MetricCard accent={accent} metric={{ detail: 'palmarès complet', label: 'Titres', value: String(office.totals.all) }} scale={scale} />
        <MetricCard accent={accent} metric={{ detail: 'championnats gagnés', label: 'Championnats', value: String(office.totals.championships) }} scale={scale} />
        <MetricCard accent={accent} metric={{ detail: 'coupes gagnées', label: 'Coupes', value: String(office.totals.cups) }} scale={scale} />
      </View>

      <TrophyShelf accent={accent} items={championships} scale={scale} title="Palmarès championnat" />
      <TrophyShelf accent={accent} items={cups} scale={scale} title="Palmarès coupes" />

      <View style={[styles.sectionCard, { minHeight: scale.s(88), padding: scale.s(8) }]}>
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionMark, { backgroundColor: accent }]} />
          <AppText numberOfLines={1} style={[styles.sectionTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
            Historique récent
          </AppText>
        </View>
        <View style={[styles.rowList, { gap: scale.s(5) }]}>
          {office.recent.length > 0 ? (
            office.recent.map((item) => (
              <View key={item.id} style={styles.detailRow}>
                <View style={styles.detailText}>
                  <AppText numberOfLines={1} style={[styles.detailLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                    {item.title}
                  </AppText>
                  <AppText numberOfLines={1} style={[styles.detailSub, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                    {item.detail}
                  </AppText>
                </View>
                <AppText numberOfLines={1} style={[styles.detailValue, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                  {formatShortDate(item.wonAt)}
                </AppText>
              </View>
            ))
          ) : (
            <View style={styles.detailRow}>
              <View style={styles.detailText}>
                <AppText numberOfLines={1} style={[styles.detailLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                  Aucun titre gagné
                </AppText>
                <AppText numberOfLines={1} style={[styles.detailSub, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                  Le palmarès commencera au premier trophée.
                </AppText>
              </View>
              <AppText numberOfLines={1} style={[styles.detailValue, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                0
              </AppText>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function TrophyShelf({
  accent,
  items,
  scale,
  title,
}: {
  accent: string;
  items: TrophyItem[];
  scale: GameScale;
  title: string;
}) {
  return (
    <View style={[styles.sectionCard, { minHeight: scale.s(124), padding: scale.s(8) }]}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionMark, { backgroundColor: accent }]} />
        <AppText numberOfLines={1} style={[styles.sectionTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
          {title}
        </AppText>
      </View>
      <View style={[styles.trophyGrid, { gap: scale.s(7) }]}>
        {items.map((item) => (
          <TrophyTile accent={accent} item={item} key={item.type} scale={scale} />
        ))}
      </View>
    </View>
  );
}

function TrophyTile({ accent, item, scale }: { accent: string; item: TrophyItem; scale: GameScale }) {
  const imageSource = trophyImageSources[item.assetKey] ?? trophyImageSources['champion-wilaya'];

  return (
    <View
      testID={`trophy-tile-${item.type.toLowerCase()}`}
      style={[
        styles.trophyTile,
        item.count > 0 && { borderColor: accent },
        { minHeight: scale.s(78), padding: scale.s(7) },
      ]}>
      <View style={[styles.trophyIconFrame, { height: scale.s(42), width: scale.s(42) }]}>
        <Image accessibilityLabel={`Trophée ${item.label}`} resizeMode="contain" source={imageSource} style={styles.trophyIconImage} />
      </View>
      <View style={styles.trophyTileText}>
        <AppText numberOfLines={2} style={[styles.trophyTileLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          {item.label}
        </AppText>
        <AppText style={[styles.trophyTileCount, { color: item.count > 0 ? accent : '#AFC0D0', fontSize: scale.fs(12), lineHeight: scale.fs(14) }]}>
          x{item.count}
        </AppText>
      </View>
    </View>
  );
}

function StatisticsDashboard({
  accent,
  club,
  facilities,
  finance,
  scale,
  season,
  squad,
}: {
  accent: string;
  club: Club | null;
  facilities: FacilitiesOffice | null;
  finance: FinanceOffice | null;
  scale: GameScale;
  season: MySeason | null;
  squad: MySquad | null;
}) {
  const statistics = buildStatisticsDashboardData({
    club,
    facilities,
    finance,
    inbox: null,
    season,
    squad,
    transferMarket: null,
    trophies: null,
  });

  return (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, { gap: scale.s(8), paddingBottom: scale.s(12) }]}
      showsVerticalScrollIndicator={false}
      style={styles.scroll}
      testID="statistics-dashboard">
      <View style={[styles.metricGrid, { gap: scale.s(7) }]}>
        <MetricCard accent={accent} metric={{ detail: 'toutes compétitions', label: 'Matchs joués', value: String(statistics.total.played) }} scale={scale} />
        <MetricCard accent={accent} metric={{ detail: 'victoires-nuls-défaites', label: 'Bilan', value: formatRecord(statistics.total) }} scale={scale} />
        <MetricCard accent={accent} metric={{ detail: 'marqués / encaissés', label: 'Buts', value: `${statistics.total.goalsFor}/${statistics.total.goalsAgainst}` }} scale={scale} />
      </View>

      <View style={[styles.sectionGrid, { gap: scale.s(8) }]}>
        {statistics.sections.map((section) => (
          <DetailSectionCard accent={accent} key={section.title} scale={scale} section={section} />
        ))}
      </View>
    </ScrollView>
  );
}

function ContractNegotiationDashboard({
  accent,
  club,
  finance,
  requestedPlayerId,
  scale,
  season,
  squad,
}: {
  accent: string;
  club: Club | null;
  finance: FinanceOffice | null;
  requestedPlayerId: string | null;
  scale: GameScale;
  season: MySeason | null;
  squad: MySquad | null;
}) {
  const queryClient = useQueryClient();
  const players = (squad?.players ?? []).filter((player) => player.contract);
  const renewalPlayers = players
    .filter((player) => isContractInOneSeasonWindow(player.contract?.expiresAt ?? null, season))
    .slice()
    .sort((left, right) => new Date(left.contract!.expiresAt).getTime() - new Date(right.contract!.expiresAt).getTime());
  const salaryTotal = finance?.accounting.seasonSalaryDueMinor ?? players.reduce((total, player) => total + (player.contract?.salaryMinor ?? 0), 0);
  const managerClubId = club?.id ?? 'club';
  const [selectedPlayer, setSelectedPlayer] = useState<SquadPlayer | null>(null);
  const [selectedNegotiation, setSelectedNegotiation] = useState<TransferNegotiationView | null>(null);
  const [dismissedRequestedPlayerId, setDismissedRequestedPlayerId] = useState<string | null>(null);
  const [negotiationError, setNegotiationError] = useState<string | null>(null);
  const negotiationsQuery = useQuery({
    queryFn: listTransferNegotiations,
    queryKey: ['transfer-negotiations'],
  });
  const createNegotiationMutation = useMutation({
    mutationFn: createTransferNegotiation,
    onError: (error) => setNegotiationError(error instanceof Error ? error.message : 'Impossible de lancer la négociation.'),
    onSuccess(response) {
      setNegotiationError(null);
      setSelectedPlayer(null);
      setSelectedNegotiation(response.negotiation);
      const renewalApplied = isAcceptedContractRenewal(response.negotiation);
      if (renewalApplied) {
        queryClient.setQueryData(['my-squad'], (current: MySquad | undefined) => applyAcceptedRenewalToSquad(current, response.negotiation));
      }
      queryClient.setQueryData(['transfer-negotiations'], (current: { negotiations: TransferNegotiationView[] } | undefined) => ({
        negotiations: mergeNegotiationList(current?.negotiations ?? [], response.negotiation),
      }));
      void queryClient.invalidateQueries({ queryKey: ['my-club-finance'] });
      void queryClient.invalidateQueries({ queryKey: ['my-club'] });
      void queryClient.invalidateQueries({ queryKey: ['my-squad'], refetchType: renewalApplied ? 'inactive' : 'active' });
    },
  });
  const sendOfferMutation = useMutation({
    mutationFn: sendTransferNegotiationOffer,
    onError: (error) => setNegotiationError(error instanceof Error ? error.message : 'Impossible d’envoyer l’offre.'),
    onSuccess(response) {
      setNegotiationError(null);
      setSelectedNegotiation(response.negotiation);
      const renewalApplied = isAcceptedContractRenewal(response.negotiation);
      if (renewalApplied) {
        queryClient.setQueryData(['my-squad'], (current: MySquad | undefined) => applyAcceptedRenewalToSquad(current, response.negotiation));
      }
      queryClient.setQueryData(['transfer-negotiations'], (current: { negotiations: TransferNegotiationView[] } | undefined) => ({
        negotiations: mergeNegotiationList(current?.negotiations ?? [], response.negotiation),
      }));
      void queryClient.invalidateQueries({ queryKey: ['my-club-finance'] });
      void queryClient.invalidateQueries({ queryKey: ['my-club'] });
      void queryClient.invalidateQueries({ queryKey: ['my-squad'], refetchType: renewalApplied ? 'inactive' : 'active' });
    },
  });
  const sellerResponseMutation = useMutation({
    mutationFn: respondTransferNegotiationAsSeller,
    onError: (error) => setNegotiationError(error instanceof Error ? error.message : 'Impossible de répondre à cette offre.'),
    onSuccess(response) {
      setNegotiationError(null);
      setSelectedNegotiation(isNegotiationOpenableForClub(response.negotiation, managerClubId) ? response.negotiation : null);
      queryClient.setQueryData(['transfer-negotiations'], (current: { negotiations: TransferNegotiationView[] } | undefined) => ({
        negotiations: mergeNegotiationList(current?.negotiations ?? [], response.negotiation),
      }));
      void queryClient.invalidateQueries({ queryKey: ['my-club-finance'] });
      void queryClient.invalidateQueries({ queryKey: ['my-club'] });
      void queryClient.invalidateQueries({ queryKey: ['manager-inbox'] });
      void queryClient.invalidateQueries({ queryKey: ['transfer-market'] });
    },
  });
  const negotiations = (negotiationsQuery.data?.negotiations ?? []).filter((item) => isNegotiationVisibleToClub(item, managerClubId));
  const activeNegotiationCount = negotiations.filter((item) => isNegotiationActiveForClub(item, managerClubId)).length;
  const historyNegotiationCount = negotiations.filter((item) => isNegotiationHistoryForClub(item, managerClubId)).length;

  useEffect(() => {
    if (!requestedPlayerId) {
      setDismissedRequestedPlayerId(null);
    }
  }, [requestedPlayerId]);

  useEffect(() => {
    if (!requestedPlayerId || dismissedRequestedPlayerId === requestedPlayerId || selectedPlayer || selectedNegotiation) {
      return;
    }
    const player = renewalPlayers.find((item) => item.id === requestedPlayerId) ?? players.find((item) => item.id === requestedPlayerId);
    if (player) {
      setSelectedPlayer(player);
    }
  }, [dismissedRequestedPlayerId, players, renewalPlayers, requestedPlayerId, selectedNegotiation, selectedPlayer]);

  const openNegotiation = (negotiation: TransferNegotiationView) => {
    setDismissedRequestedPlayerId(null);
    setSelectedPlayer(null);
    setSelectedNegotiation(negotiation);
  };
  const openRenewal = (player: SquadPlayer) => {
    setDismissedRequestedPlayerId(null);
    setSelectedNegotiation(null);
    setSelectedPlayer(player);
  };

  return (
    <>
      <View style={[styles.transferDashboard, { gap: scale.s(8) }]} testID="contract-negotiation-dashboard">
        <View style={[styles.transferCompactHeader, { borderColor: accent, gap: scale.s(8), padding: scale.s(8) }]}>
          <View style={styles.transferCompactTitleBlock}>
            <AppText style={[styles.eyebrow, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
              Dossiers
            </AppText>
            <AppText style={[styles.transferCompactTitle, { fontSize: scale.fs(16), lineHeight: scale.fs(19) }]}>
              Négociations
            </AppText>
            <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
              Contrats, offres et renouvellements
            </AppText>
          </View>
          <View style={[styles.transferHeaderChipGroup, { gap: scale.s(6) }]}>
            <View style={[styles.transferHeaderChip, { borderColor: accent, paddingHorizontal: scale.s(8), paddingVertical: scale.s(5) }]}>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                En cours
              </AppText>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipValue, { color: accent, fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
                {activeNegotiationCount}
              </AppText>
              <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                dossier(s) actif(s)
              </AppText>
            </View>
            <View style={[styles.transferHeaderChip, { borderColor: 'rgba(145,185,225,0.26)', paddingHorizontal: scale.s(8), paddingVertical: scale.s(5) }]}>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                À renouveler
              </AppText>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipValue, { color: '#EAF3FF', fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
                {renewalPlayers.length}
              </AppText>
              <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                1 saison ou moins
              </AppText>
            </View>
            <View style={[styles.transferHeaderChip, { borderColor: 'rgba(145,185,225,0.26)', paddingHorizontal: scale.s(8), paddingVertical: scale.s(5) }]}>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                Masse salariale
              </AppText>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipValue, { color: '#EAF3FF', fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
                {formatCompactMoney(salaryTotal)}
              </AppText>
              <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                saison en cours
              </AppText>
            </View>
          </View>
        </View>

        <View testID="contract-negotiation-workspace" style={[styles.transferWorkspace, { gap: scale.s(8) }]}>
          <ContractNegotiationColumn
            accent={accent}
            flex={1.15}
            mode="active"
            myClubId={managerClubId}
            negotiations={negotiations}
            onOpen={openNegotiation}
            scale={scale}
            scrollTestID="contract-active-scroll"
            testID="contract-active-column"
            title="Négociations en cours"
          />

          <ContractRenewalColumn
            accent={accent}
            flex={1.35}
            onOpen={openRenewal}
            players={renewalPlayers}
            scale={scale}
            scrollTestID="contract-renewals-scroll"
            season={season}
            testID="contract-renewals-column"
          />

          <ContractNegotiationColumn
            accent={accent}
            flex={1}
            mode="history"
            myClubId={managerClubId}
            negotiations={negotiations}
            onOpen={openNegotiation}
            scale={scale}
            scrollTestID="contract-history-scroll"
            testID="contract-history-column"
            title="Historique"
          />
        </View>
      </View>

      <TransferNegotiationModal
        accent={accent}
        error={negotiationError}
        myClubId={managerClubId}
        negotiation={selectedNegotiation}
        onBuyerOffer={(negotiationId, terms) => sendOfferMutation.mutate({ negotiationId, terms })}
        onClose={() => {
          setNegotiationError(null);
          if (requestedPlayerId) {
            setDismissedRequestedPlayerId(requestedPlayerId);
          }
          setSelectedNegotiation(null);
          setSelectedPlayer(null);
        }}
        onCreate={(playerId, terms) => createNegotiationMutation.mutate({ playerId, terms })}
        onSellerResponse={(negotiationId, decision, terms) => sellerResponseMutation.mutate({ decision, negotiationId, terms })}
        pending={createNegotiationMutation.isPending || sendOfferMutation.isPending || sellerResponseMutation.isPending}
        player={selectedPlayer ? squadPlayerToNegotiationPlayer(selectedPlayer) : null}
        scale={scale}
        squadPlayers={squad?.players ?? []}
      />
    </>
  );
}

function ContractNegotiationColumn({
  accent,
  flex,
  mode,
  myClubId,
  negotiations,
  onOpen,
  scale,
  scrollTestID,
  testID,
  title,
}: {
  accent: string;
  flex: number;
  mode: 'active' | 'history';
  myClubId: string;
  negotiations: TransferNegotiationView[];
  onOpen: (negotiation: TransferNegotiationView) => void;
  scale: GameScale;
  scrollTestID: string;
  testID: string;
  title: string;
}) {
  const shownNegotiations = negotiations
    .filter((item) => mode === 'history' ? isNegotiationHistoryForClub(item, myClubId) : isNegotiationActiveForClub(item, myClubId))
    .slice(0, 8);
  const emptyLabel = mode === 'history'
    ? 'Aucun dossier terminé pour le moment.'
    : 'Aucune négociation active pour le moment.';

  return (
    <View testID={testID} style={[styles.transferWorkspacePanel, { flex, padding: scale.s(8) }]}>
      <View style={styles.transferPanelHeader}>
        <View style={styles.financePanelTitleRow}>
          <Handshake color={accent} size={scale.s(14)} strokeWidth={2.8} />
          <AppText style={[styles.financePanelTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
            {title}
          </AppText>
        </View>
        <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
          {shownNegotiations.length}
        </AppText>
      </View>

      <ScrollView
        contentContainerStyle={{ gap: scale.s(6), paddingBottom: scale.s(28), paddingTop: scale.s(7) }}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        style={styles.transferCardScroll}
        testID={scrollTestID}>
        {shownNegotiations.length ? (
          shownNegotiations.map((item) => {
            const readOnly = !isNegotiationOpenableForClub(item, myClubId);
            const tone = getNegotiationStatusTone(item.negotiation.status, accent);
            return (
              <Pressable
                accessibilityLabel={`Ouvrir négociation ${item.negotiation.player.displayName}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: readOnly }}
                disabled={readOnly}
                key={item.negotiation.id}
                onPress={readOnly ? undefined : () => onOpen(item)}
                style={({ pressed }) => [
                  styles.contractNegotiationRow,
                  { borderColor: tone, minHeight: scale.s(40), paddingHorizontal: scale.s(7), paddingVertical: scale.s(5) },
                  pressed && !readOnly && styles.pressedSoft,
                ]}>
                <View style={styles.transferNegotiationText}>
                  <AppText numberOfLines={1} style={[styles.sponsorName, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                    {item.negotiation.player.displayName}
                  </AppText>
                  <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                    {formatNegotiationDirectionLabel(item, myClubId)}
                  </AppText>
                  <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                    {formatCompactMoney(item.negotiation.transferFeeMinor)}
                  </AppText>
                </View>
                <AppText numberOfLines={1} style={[styles.contractNegotiationStatus, { color: tone, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                  {formatNegotiationStatusLabelForClub(item, myClubId)}
                </AppText>
              </Pressable>
            );
          })
        ) : (
          <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
            {emptyLabel}
          </AppText>
        )}
      </ScrollView>
    </View>
  );
}

function ContractRenewalColumn({
  accent,
  flex,
  onOpen,
  players,
  scale,
  scrollTestID,
  season,
  testID,
}: {
  accent: string;
  flex: number;
  onOpen: (player: SquadPlayer) => void;
  players: SquadPlayer[];
  scale: GameScale;
  scrollTestID: string;
  season: MySeason | null;
  testID: string;
}) {
  return (
    <View testID={testID} style={[styles.transferWorkspacePanel, { flex, padding: scale.s(8) }]}>
      <View style={styles.transferPanelHeader}>
        <View style={styles.financePanelTitleRow}>
          <FileSignature color={accent} size={scale.s(14)} strokeWidth={2.8} />
          <AppText style={[styles.financePanelTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
            Contrats à 1 saison
          </AppText>
        </View>
        <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
          {players.length}
        </AppText>
      </View>

      <View style={[styles.contractRenewalHeader, { marginTop: scale.s(7) }]}>
        <AppText style={[styles.contractRenewalPlayerColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          Joueur
        </AppText>
        <AppText style={[styles.contractRenewalSmallColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          Poste
        </AppText>
        <AppText style={[styles.contractRenewalDateColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          Fin
        </AppText>
        <AppText style={[styles.contractRenewalMoneyColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          Salaire
        </AppText>
      </View>

      <ScrollView
        contentContainerStyle={{ gap: scale.s(5), paddingBottom: scale.s(28), paddingTop: scale.s(5) }}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        style={styles.transferCardScroll}
        testID={scrollTestID}>
        {players.length ? (
          players.map((player) => (
            <Pressable
              accessibilityLabel={`Renouveler ${player.displayName}`}
              accessibilityRole="button"
              key={player.id}
              onPress={() => onOpen(player)}
              style={({ pressed }) => [
                styles.contractRenewalRow,
                { borderColor: 'rgba(145,185,225,0.18)', minHeight: scale.s(40), paddingHorizontal: scale.s(6), paddingVertical: scale.s(4) },
                pressed && styles.pressedSoft,
              ]}>
              <View style={styles.contractRenewalPlayerCell}>
                <AppText numberOfLines={1} style={[styles.sponsorName, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                  {player.displayName}
                </AppText>
                <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                  {formatContractSeasonWindow(player.contract!.expiresAt, season)}
                </AppText>
              </View>
              <AppText style={[styles.contractRenewalSmallValue, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                {formatPosition(player.position)}
              </AppText>
              <AppText style={[styles.contractRenewalDateValue, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                {formatShortDate(player.contract!.expiresAt)}
              </AppText>
              <AppText numberOfLines={1} style={[styles.contractRenewalMoneyValue, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                {formatCompactMoney(player.contract!.salaryMinor)}
              </AppText>
            </Pressable>
          ))
        ) : (
          <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
            Aucun contrat à une saison ou moins.
          </AppText>
        )}
      </ScrollView>
    </View>
  );
}

function TransferMarketDashboard({
  accent,
  club,
  finance,
  scale,
  squad,
  transferMarket,
}: {
  accent: string;
  club: Club | null;
  finance: FinanceOffice | null;
  scale: GameScale;
  squad: MySquad | null;
  transferMarket: TransferMarketOffice | null;
}) {
  const market = transferMarket ?? buildFallbackTransferMarketOffice(club, finance, squad);
  const managerClubId = market.club.id;
  const queryClient = useQueryClient();
  const [searchText, setSearchText] = useState('');
  const [sourceFilter, setSourceFilter] = useState<TransferMarketSourceFilter>('ALL');
  const [positionFilter, setPositionFilter] = useState<TransferPlayerPosition | 'ALL'>('ALL');
  const [minimumOverallText, setMinimumOverallText] = useState('');
  const [minimumPotentialText, setMinimumPotentialText] = useState('');
  const [maximumAgeText, setMaximumAgeText] = useState('');
  const [maximumPriceText, setMaximumPriceText] = useState('');
  const [page, setPage] = useState(1);
  const [selectedPlayer, setSelectedPlayer] = useState<TransferMarketPlayer | null>(null);
  const [negotiationPlayer, setNegotiationPlayer] = useState<TransferMarketPlayer | null>(null);
  const [selectedNegotiation, setSelectedNegotiation] = useState<TransferNegotiationView | null>(null);
  const [negotiationError, setNegotiationError] = useState<string | null>(null);
  const negotiationsQuery = useQuery({
    queryFn: listTransferNegotiations,
    queryKey: ['transfer-negotiations'],
  });
  const createNegotiationMutation = useMutation({
    mutationFn: createTransferNegotiation,
    onError: (error) => setNegotiationError(error instanceof Error ? error.message : 'Impossible de lancer la négociation.'),
    onSuccess: (response) => {
      setNegotiationError(null);
      setNegotiationPlayer(null);
      setSelectedNegotiation(response.negotiation);
      queryClient.setQueryData(['transfer-negotiations'], (current: { negotiations: TransferNegotiationView[] } | undefined) => ({
        negotiations: mergeNegotiationList(current?.negotiations ?? [], response.negotiation),
      }));
      void queryClient.invalidateQueries({ queryKey: ['my-club-finance'] });
      void queryClient.invalidateQueries({ queryKey: ['my-club'] });
      void queryClient.invalidateQueries({ queryKey: ['manager-inbox'] });
      void queryClient.invalidateQueries({ queryKey: ['transfer-market'] });
    },
  });
  const sendOfferMutation = useMutation({
    mutationFn: sendTransferNegotiationOffer,
    onError: (error) => setNegotiationError(error instanceof Error ? error.message : 'Impossible d’envoyer cette offre.'),
    onSuccess: (response) => {
      setNegotiationError(null);
      setSelectedNegotiation(response.negotiation);
      queryClient.setQueryData(['transfer-negotiations'], (current: { negotiations: TransferNegotiationView[] } | undefined) => ({
        negotiations: mergeNegotiationList(current?.negotiations ?? [], response.negotiation),
      }));
      void queryClient.invalidateQueries({ queryKey: ['my-club-finance'] });
      void queryClient.invalidateQueries({ queryKey: ['my-club'] });
      void queryClient.invalidateQueries({ queryKey: ['manager-inbox'] });
      void queryClient.invalidateQueries({ queryKey: ['transfer-market'] });
    },
  });
  const sellerResponseMutation = useMutation({
    mutationFn: respondTransferNegotiationAsSeller,
    onError: (error) => setNegotiationError(error instanceof Error ? error.message : 'Impossible de répondre à cette offre.'),
    onSuccess: (response) => {
      setNegotiationError(null);
      setSelectedNegotiation(isNegotiationVisibleToClub(response.negotiation, managerClubId) ? response.negotiation : null);
      queryClient.setQueryData(['transfer-negotiations'], (current: { negotiations: TransferNegotiationView[] } | undefined) => ({
        negotiations: mergeNegotiationList(current?.negotiations ?? [], response.negotiation),
      }));
      void queryClient.invalidateQueries({ queryKey: ['my-club-finance'] });
      void queryClient.invalidateQueries({ queryKey: ['my-club'] });
      void queryClient.invalidateQueries({ queryKey: ['manager-inbox'] });
      void queryClient.invalidateQueries({ queryKey: ['transfer-market'] });
    },
  });
  const pageSize = 6;
  const minimumOverall = parsePositiveInteger(minimumOverallText) ?? 0;
  const minimumPotential = parsePositiveInteger(minimumPotentialText) ?? 0;
  const ageFilter = parsePositiveInteger(maximumAgeText);
  const maximumPriceMinor = parseTransferPriceLimitMinor(maximumPriceText);
  const negotiations = (negotiationsQuery.data?.negotiations ?? []).filter((item) => isNegotiationVisibleToClub(item, managerClubId));
  const searchQuery = normalizeTransferSearchText(searchText);
  const marketPlayers = market.players
    .filter((player) => !hasAcceptedNegotiationForPlayer(negotiations, player.id))
    .map((player) => hasActiveNegotiationForPlayer(negotiations, player.id)
      ? { ...player, negotiationStatusLabel: 'Déjà en négociation' }
      : player);
  const visiblePlayers = marketPlayers.filter((player) => {
    if (searchQuery) {
      const playerSearchText = normalizeTransferSearchText([
        player.displayName,
        player.clubName ?? 'Sans club',
        formatPosition(player.position),
        positionLongLabel(player.position),
        player.sourceLabel,
      ].join(' '));
      if (!playerSearchText.includes(searchQuery)) return false;
    }
    if (sourceFilter !== 'ALL' && player.source !== sourceFilter) return false;
    if (positionFilter !== 'ALL' && player.position !== positionFilter) return false;
    if (player.overall < minimumOverall) return false;
    if (player.potential < minimumPotential) return false;
    if (ageFilter !== null && player.age !== ageFilter) return false;
    if (maximumPriceMinor !== null && player.valueMinor > maximumPriceMinor) return false;
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(visiblePlayers.length / pageSize));
  const activePage = Math.min(page, totalPages);
  const paginatedPlayers = visiblePlayers.slice((activePage - 1) * pageSize, activePage * pageSize);
  const sourceFilters = market.filters.sources.length
    ? market.filters.sources
    : (['ALL', 'FREE_AGENT', 'LISTED_BY_CLUB'] as TransferMarketSourceFilter[]);
  const positionFilters: Array<TransferPlayerPosition | 'ALL'> = ['ALL', ...market.filters.positions];
  const windowTitle = market.window.isOpen ? market.window.currentWindowLabel ?? 'Mercato ouvert' : market.window.nextWindowLabel;
  const windowDate = formatShortDate(market.window.isOpen ? market.window.closesAt ?? market.window.nextWindowClosesAt : market.window.nextWindowOpensAt);
  const windowStatus = market.window.isOpen ? 'Mercato ouvert' : 'Mercato fermé';
  const activeDealCount = negotiations.filter((item) => item.negotiation.buyerClubId === market.club.id && isActiveTransferNegotiationStatus(item.negotiation.status)).length;
  const acceptedDealCount = negotiations.filter((item) => item.negotiation.buyerClubId === market.club.id && item.negotiation.status === 'ACCEPTED').length;
  const visibleActiveNegotiationCount = negotiations.filter((item) => isNegotiationActiveForClub(item, managerClubId)).length;
  const pendingCommitmentMinor = negotiations.reduce((total, item) => {
    if (item.negotiation.buyerClubId !== market.club.id || !isActiveTransferNegotiationStatus(item.negotiation.status)) {
      return total;
    }
    return total + estimateNegotiationCommitmentMinor(item);
  }, 0);
  const currentBudgetMinor = finance?.accounting.budgetMinor ?? club?.economySummary?.budgetMinor ?? club?.budgetMinor ?? market.summary.safeTransferBudgetMinor;
  const netBudgetMinor = Math.max(0, currentBudgetMinor - pendingCommitmentMinor);
  const openNegotiationForPlayer = (player: TransferMarketPlayer) => {
    setNegotiationError(null);
    setSelectedPlayer(null);
    const existingNegotiation = findBlockingNegotiationForPlayer(negotiations, player.id);
    setNegotiationPlayer(null);
    setSelectedNegotiation(existingNegotiation ?? null);
    if (!existingNegotiation) {
      setNegotiationPlayer(player);
    }
  };
  useEffect(() => {
    setPage(1);
  }, [maximumAgeText, maximumPriceText, minimumOverallText, minimumPotentialText, positionFilter, searchText, sourceFilter]);

  return (
    <>
      <View style={[styles.transferDashboard, { gap: scale.s(8) }]} testID="transfer-market-dashboard">
        <View style={[styles.transferCompactHeader, { borderColor: accent, gap: scale.s(8), padding: scale.s(8) }]}>
          <View style={styles.transferCompactTitleBlock}>
            <AppText style={[styles.eyebrow, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
              Marché
            </AppText>
            <AppText style={[styles.transferCompactTitle, { fontSize: scale.fs(16), lineHeight: scale.fs(19) }]}>
              Transfert
            </AppText>
            <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
              {windowStatus}
            </AppText>
          </View>
          <View style={[styles.transferHeaderChipGroup, { gap: scale.s(6) }]}>
            <View style={[styles.transferHeaderChip, { borderColor: accent, paddingHorizontal: scale.s(8), paddingVertical: scale.s(5) }]}>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                Prochain mercato
              </AppText>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipValue, { color: accent, fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
                {windowDate}
              </AppText>
              <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                {windowTitle} le {windowDate}
              </AppText>
            </View>
            <View style={[styles.transferHeaderChip, { borderColor: 'rgba(145,185,225,0.26)', paddingHorizontal: scale.s(8), paddingVertical: scale.s(5) }]}>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                Budget net
              </AppText>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipValue, { color: '#EAF3FF', fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
                {formatCompactMoney(netBudgetMinor)}
              </AppText>
              <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                prudent {formatCompactMoney(market.summary.safeTransferBudgetMinor)}
              </AppText>
            </View>
            <View style={[styles.transferHeaderChip, { borderColor: 'rgba(145,185,225,0.26)', paddingHorizontal: scale.s(8), paddingVertical: scale.s(5) }]}>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                Dossiers
              </AppText>
              <AppText numberOfLines={1} style={[styles.transferHeaderChipValue, { color: accent, fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
                {activeDealCount} actifs
              </AppText>
              <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                {acceptedDealCount} accord(s)
              </AppText>
            </View>
          </View>
          <Pressable
            accessibilityLabel="Aller vers négociations transfert"
            accessibilityRole="button"
            onPress={() => router.push('/club/manager-office/contracts')}
            style={({ pressed }) => [
              styles.transferGoNegotiationsButton,
              { backgroundColor: accent, minHeight: scale.s(34), paddingHorizontal: scale.s(10) },
              pressed && styles.pressedSoft,
            ]}>
            <Handshake color="#061421" size={scale.s(13)} strokeWidth={2.8} />
            <AppText style={[styles.transferGoNegotiationsText, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
              Négociations
            </AppText>
          </Pressable>
        </View>

        {visibleActiveNegotiationCount > 0 ? (
          <View style={[styles.transferNoticeBar, { borderColor: accent, padding: scale.s(7) }]}>
            <Handshake color={accent} size={scale.s(12)} strokeWidth={2.7} />
            <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
              {visibleActiveNegotiationCount} dossier(s) en cours. Ouvre Négociations pour répondre ou suivre les offres.
            </AppText>
          </View>
        ) : null}

        <View testID="transfer-workspace" style={[styles.transferWorkspace, { gap: scale.s(8) }]}>
          <View testID="transfer-filters-column" style={[styles.transferWorkspacePanel, styles.transferFiltersColumn, { flex: 0.85, padding: scale.s(8) }]}>
            <View style={styles.transferPanelHeader}>
              <View style={styles.financePanelTitleRow}>
                <SlidersHorizontal color={accent} size={scale.s(14)} strokeWidth={2.8} />
              <AppText style={[styles.financePanelTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
                Filtres
              </AppText>
              </View>
              <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                {visiblePlayers.length}
              </AppText>
            </View>
            <ScrollView
              contentContainerStyle={{ gap: scale.s(7), paddingBottom: scale.s(28) }}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              style={styles.transferCardScroll}
              testID="transfer-filters-scroll">
              <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                Recherche rapide
              </AppText>

              <View style={[styles.transferSearchInputWrap, { minHeight: scale.s(31), paddingHorizontal: scale.s(8) }]}>
                <Search color="#7890A8" size={scale.s(12)} strokeWidth={2.5} />
                <TextInput
                  accessibilityLabel="Rechercher joueur transfert"
                  onChangeText={setSearchText}
                  placeholder="Nom ou club"
                  placeholderTextColor="#7890A8"
                  style={[styles.transferSearchInput, { fontSize: scale.fs(8), lineHeight: scale.fs(10), minHeight: scale.s(25) }]}
                  value={searchText}
                />
                {searchText ? (
                  <Pressable
                    accessibilityLabel="Effacer recherche transfert"
                    accessibilityRole="button"
                    onPress={() => setSearchText('')}
                    style={({ pressed }) => [styles.transferSearchClearButton, pressed && styles.pressedSoft]}>
                    <X color="#EAF3FF" size={scale.s(11)} strokeWidth={2.6} />
                  </Pressable>
                ) : null}
              </View>

              <View style={[styles.transferFilterStack, { gap: scale.s(7) }]}>
                <TransferSelectButton
                  accessibilityLabel="Changer situation joueur transfert"
                  accent={accent}
                  label="Situation joueur"
                  onPress={() => setSourceFilter(nextTransferFilter(sourceFilters, sourceFilter))}
                  scale={scale}
                  value={formatTransferSourceFilter(sourceFilter)}
                />
                <TransferSelectButton
                  accessibilityLabel="Changer poste transfert"
                  accent={accent}
                  label="Poste"
                  onPress={() => setPositionFilter(nextTransferFilter(positionFilters, positionFilter))}
                  scale={scale}
                  value={positionFilter === 'ALL' ? 'Tous postes' : formatPosition(positionFilter)}
                />
                <TransferNumberFilterInput
                  label="GEN min"
                  onChangeText={setMinimumOverallText}
                  placeholder="GEN min"
                  scale={scale}
                  value={minimumOverallText}
                />
                <TransferNumberFilterInput
                  label="Âge"
                  onChangeText={setMaximumAgeText}
                  placeholder="Âge"
                  scale={scale}
                  value={maximumAgeText}
                />
                <TransferNumberFilterInput
                  label="Potentiel min"
                  onChangeText={setMinimumPotentialText}
                  placeholder="Pot. min"
                  scale={scale}
                  value={minimumPotentialText}
                />
                <TransferNumberFilterInput
                  allowDecimal
                  label="Prix max (M)"
                  onChangeText={setMaximumPriceText}
                  placeholder="Prix max (M)"
                  scale={scale}
                  value={maximumPriceText}
                />
              </View>
              <View style={styles.transferFilterFooter}>
                <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                  {visiblePlayers.length} joueur(s) affiché(s)
                </AppText>
                <Pressable
                  accessibilityLabel="Réinitialiser les filtres transfert"
                  accessibilityRole="button"
                  onPress={() => {
                    setSourceFilter('ALL');
                    setPositionFilter('ALL');
                    setMinimumOverallText('');
                    setMinimumPotentialText('');
                    setMaximumAgeText('');
                    setMaximumPriceText('');
                  }}
                  style={({ pressed }) => [
                    styles.transferResetButton,
                    { borderColor: accent, paddingHorizontal: scale.s(8), paddingVertical: scale.s(4) },
                    pressed && styles.pressedSoft,
                  ]}>
                  <AppText style={[styles.transferResetText, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                    Reset
                  </AppText>
                </Pressable>
              </View>
            </ScrollView>
          </View>

          <View testID="transfer-players-column" style={[styles.transferWorkspacePanel, styles.transferPlayersColumn, { flex: 3.15, padding: scale.s(8) }]}>
            <View style={styles.transferPanelHeader}>
              <View style={styles.financePanelTitleRow}>
                <Search color={accent} size={scale.s(14)} strokeWidth={2.8} />
                <AppText style={[styles.financePanelTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
                  Liste des joueurs
                </AppText>
              </View>
              <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                {visiblePlayers.length} cible(s)
              </AppText>
            </View>
            <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10), marginTop: scale.s(4) }]}>
              Marché des joueurs
            </AppText>
            <View testID="transfer-market-list" style={[styles.transferListHeader, { marginTop: scale.s(7) }]}>
              <AppText style={[styles.transferListHeaderText, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                Joueur
              </AppText>
              <AppText style={[styles.transferListStatusColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                Situation
              </AppText>
              <AppText style={[styles.transferListPositionColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                Poste
              </AppText>
              <AppText style={[styles.transferListColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                Âge
              </AppText>
              <AppText style={[styles.transferListColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                GEN
              </AppText>
              <AppText style={[styles.transferListColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                POT
              </AppText>
              <AppText style={[styles.transferListWideColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                Prix
              </AppText>
              <AppText style={[styles.transferListWideColumn, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                Salaire approx.
              </AppText>
            </View>
            <ScrollView
              contentContainerStyle={{ paddingBottom: scale.s(30) }}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              style={styles.transferCardScroll}
              testID="transfer-players-scroll">
              {visiblePlayers.length ? (
                paginatedPlayers.map((player) => (
                  <TransferPlayerRow
                    accent={accent}
                    key={player.id}
                    onPress={() => setSelectedPlayer(player)}
                    player={player}
                    scale={scale}
                    selected={selectedPlayer?.id === player.id}
                  />
                ))
              ) : (
                <View style={[styles.transferEmptyState, { marginTop: scale.s(7), padding: scale.s(10) }]}>
                  <AppText style={[styles.financePanelTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
                    Aucun joueur pour ces filtres
                  </AppText>
                  <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                    Relâche le poste, le GEN ou le potentiel pour élargir la liste.
                  </AppText>
                </View>
              )}
            </ScrollView>
            <View style={[styles.transferPaginationRow, { marginTop: scale.s(8) }]}>
              <Pressable
                accessibilityLabel="Page précédente transferts"
                accessibilityRole="button"
                disabled={activePage <= 1}
                onPress={() => setPage((current) => Math.max(1, current - 1))}
                style={({ pressed }) => [
                  styles.transferPageButton,
                  { borderColor: accent, paddingHorizontal: scale.s(8), paddingVertical: scale.s(5) },
                  activePage <= 1 && styles.disabledAction,
                  pressed && styles.pressedSoft,
                ]}>
                <AppText style={[styles.transferPageButtonText, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                  Préc.
                </AppText>
              </Pressable>
              <AppText style={[styles.transferPageText, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                Page {activePage} / {totalPages}
              </AppText>
              <Pressable
                accessibilityLabel="Page suivante transferts"
                accessibilityRole="button"
                disabled={activePage >= totalPages}
                onPress={() => setPage((current) => Math.min(totalPages, current + 1))}
                style={({ pressed }) => [
                  styles.transferPageButton,
                  { borderColor: accent, paddingHorizontal: scale.s(8), paddingVertical: scale.s(5) },
                  activePage >= totalPages && styles.disabledAction,
                  pressed && styles.pressedSoft,
                ]}>
                <AppText style={[styles.transferPageButtonText, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                  Suiv.
                </AppText>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
      <TransferPlayerDetailModal
        accent={accent}
        onClose={() => setSelectedPlayer(null)}
        onNegotiate={openNegotiationForPlayer}
        player={selectedPlayer}
        scale={scale}
      />
      <TransferNegotiationModal
        accent={accent}
        error={negotiationError}
        myClubId={market.club.id}
        negotiation={selectedNegotiation}
        onBuyerOffer={(negotiationId, terms) => sendOfferMutation.mutate({ negotiationId, terms })}
        onClose={() => {
          setNegotiationError(null);
          setNegotiationPlayer(null);
          setSelectedNegotiation(null);
        }}
        onCreate={(playerId, terms) => createNegotiationMutation.mutate({ playerId, terms })}
        onSellerResponse={(negotiationId, decision, terms) => sellerResponseMutation.mutate({ decision, negotiationId, terms })}
        pending={createNegotiationMutation.isPending || sendOfferMutation.isPending || sellerResponseMutation.isPending}
        player={negotiationPlayer}
        scale={scale}
        squadPlayers={squad?.players ?? []}
      />
    </>
  );
}

function TransferInfoPill({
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
    <View style={[styles.transferInfoPill, { borderColor: accent, minHeight: scale.s(38), padding: scale.s(6) }]}>
      <AppText numberOfLines={1} style={[styles.transferInfoLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
        {label}
      </AppText>
      <AppText numberOfLines={1} style={[styles.transferInfoValue, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {value}
      </AppText>
    </View>
  );
}

function TransferQuickFilterButton({
  active,
  accent,
  label,
  onPress,
  scale,
}: {
  active: boolean;
  accent: string;
  label: string;
  onPress: () => void;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityLabel={`Filtre transfert ${label}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.transferQuickFilterButton,
        {
          backgroundColor: active ? accent : 'rgba(8,30,50,0.66)',
          borderColor: active ? accent : 'rgba(145,185,225,0.28)',
          minHeight: scale.s(28),
          paddingHorizontal: scale.s(10),
        },
        pressed && styles.pressedSoft,
      ]}>
      <AppText style={[styles.transferQuickFilterText, { color: active ? '#061421' : '#EAF3FF', fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {label}
      </AppText>
    </Pressable>
  );
}

function TransferSelectButton({
  accessibilityLabel,
  accent,
  label,
  onPress,
  scale,
  value,
}: {
  accessibilityLabel: string;
  accent: string;
  label: string;
  onPress: () => void;
  scale: GameScale;
  value: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.transferSelectButton,
        { borderColor: accent, paddingHorizontal: scale.s(8), paddingVertical: scale.s(6) },
        pressed && styles.pressedSoft,
      ]}>
      <View style={styles.transferSelectTextBlock}>
        <AppText numberOfLines={1} style={[styles.transferSelectLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
          {label}
        </AppText>
        <AppText numberOfLines={1} style={[styles.transferSelectValue, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          {value}
        </AppText>
      </View>
      <ChevronDown color={accent} size={scale.s(12)} strokeWidth={2.7} />
    </Pressable>
  );
}

function TransferNumberFilterInput({
  allowDecimal,
  label,
  onChangeText,
  placeholder,
  scale,
  value,
}: {
  allowDecimal?: boolean;
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.transferNumberInputWrap, { paddingHorizontal: scale.s(7), paddingVertical: scale.s(5) }]}>
      <AppText style={[styles.transferSelectLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
        {label}
      </AppText>
      <TextInput
        keyboardType="decimal-pad"
        onChangeText={(text) => onChangeText(normalizeTransferNumberInput(text, allowDecimal))}
        placeholder={placeholder}
        placeholderTextColor="#7890A8"
        style={[styles.transferNumberInput, { fontSize: scale.fs(8), lineHeight: scale.fs(10), minHeight: scale.s(21) }]}
        value={value}
      />
    </View>
  );
}

function TransferPlayerRow({
  accent,
  onPress,
  player,
  scale,
  selected,
}: {
  accent: string;
  onPress: () => void;
  player: TransferMarketPlayer;
  scale: GameScale;
  selected?: boolean;
}) {
  const expensive = player.affordability === 'EXPENSIVE';

  return (
    <Pressable
      accessibilityLabel={`Ouvrir fiche ${player.displayName}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.transferListRow,
        expensive && styles.transferPlayerCardExpensive,
        selected && { backgroundColor: 'rgba(249,200,64,0.12)', borderColor: accent },
        { paddingHorizontal: scale.s(6), paddingVertical: scale.s(3) },
        pressed && styles.pressedSoft,
      ]}>
      <View style={styles.transferListMainCell}>
        <View style={styles.transferListIdentityCell}>
          <ClubAssetImage
            fallback={<ShieldCheck color="#AEBAD0" size={scale.s(10)} strokeWidth={2.5} />}
            size={scale.s(18)}
            style={styles.transferClubCrest}
            url={player.clubCrestUrl}
          />
          <View style={styles.transferListNameBlock}>
            <AppText numberOfLines={1} style={[styles.sponsorName, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
              {player.displayName}
            </AppText>
            <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
              {player.clubName ?? 'Sans club'} - {player.arrivalLabel}
            </AppText>
          </View>
        </View>
      </View>
      <View testID={`transfer-player-status-${player.id}`} style={styles.transferListStatusValue}>
        <AppText numberOfLines={1} style={[styles.transferListStatusSource, { color: accent, fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
          {player.sourceLabel}
        </AppText>
        <AppText numberOfLines={1} style={[styles.transferListStatusText, { fontSize: scale.fs(5), lineHeight: scale.fs(7) }]}>
          {player.negotiationStatusLabel}
        </AppText>
      </View>
      <AppText style={[styles.transferListPositionValue, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {formatPosition(player.position)}
      </AppText>
      <AppText style={[styles.transferListColumnValue, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {player.age}
      </AppText>
      <AppText style={[styles.transferListColumnValue, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {player.overall}
      </AppText>
      <AppText style={[styles.transferListColumnValue, { color: '#EAF3FF', fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {player.potential}
      </AppText>
      <AppText numberOfLines={1} style={[styles.transferListWideValue, { color: expensive ? '#FFB870' : '#EAF3FF', fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {formatCompactMoney(player.valueMinor)}
      </AppText>
      <AppText numberOfLines={1} style={[styles.transferListWideValue, { color: '#EAF3FF', fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {formatCompactMoney(player.salaryMinor)}
      </AppText>
    </Pressable>
  );
}

function TransferPlayerDetailModal({
  accent,
  onClose,
  onNegotiate,
  player,
  scale,
}: {
  accent: string;
  onClose: () => void;
  onNegotiate: (player: TransferMarketPlayer) => void;
  player: TransferMarketPlayer | null;
  scale: GameScale;
}) {
  const attributes = player ? buildTransferAttributeGroups(player) : [];

  return (
    <Modal animationType="fade" transparent visible={Boolean(player)} onRequestClose={onClose}>
      <View style={styles.mailModalBackdrop}>
        {player ? (
          <View testID="transfer-player-profile-modal" style={[styles.transferPlayerProfileModal, { borderColor: accent }]}>
            <View style={styles.mailModalHeader}>
              <View style={styles.mailModalTitleBlock}>
                <AppText style={[styles.mailModalMeta, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                  Vue recrutement
                </AppText>
                <AppText numberOfLines={1} style={[styles.mailModalTitle, { fontSize: scale.fs(14), lineHeight: scale.fs(17) }]}>
                  {player.displayName}
                </AppText>
              </View>
              <Pressable
                accessibilityLabel="Fermer fiche joueur"
                accessibilityRole="button"
                onPress={onClose}
                style={({ pressed }) => [styles.mailModalCloseButton, pressed && styles.pressedSoft]}>
                <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.8} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={{ gap: scale.s(8), paddingBottom: scale.s(8) }}
              showsVerticalScrollIndicator={false}
              style={styles.transferPlayerProfileScroll}>
              <View testID="transfer-player-sheet" style={{ gap: scale.s(8) }}>
                <View testID="transfer-player-hero-card" style={[styles.transferPlayerHeroCard, { borderColor: accent, gap: scale.s(10), padding: scale.s(10) }]}>
                  <View style={[styles.transferPlayerRatingStack, { gap: scale.s(6) }]}>
                    <View style={[styles.transferPlayerMainRating, { borderColor: accent, height: scale.s(62), width: scale.s(62) }]}>
                      <AppText style={[styles.transferPlayerMainRatingValue, { fontSize: scale.fs(20), lineHeight: scale.fs(22) }]}>
                        {player.overall}
                      </AppText>
                      <AppText style={[styles.transferPlayerRatingLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                        GEN
                      </AppText>
                    </View>
                    <View style={[styles.transferPlayerMiniRating, { borderColor: 'rgba(145,185,225,0.28)', paddingHorizontal: scale.s(7), paddingVertical: scale.s(4) }]}>
                      <AppText style={[styles.transferPlayerRatingLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                        Potentiel
                      </AppText>
                      <AppText style={[styles.transferPlayerMiniRatingValue, { color: accent, fontSize: scale.fs(11), lineHeight: scale.fs(13) }]}>
                        {player.potential}
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.transferPlayerHeroBody}>
                    <View style={styles.transferPlayerHeroTop}>
                      <ClubAssetImage
                        fallback={<ShieldCheck color="#AEBAD0" size={scale.s(16)} strokeWidth={2.5} />}
                        size={scale.s(34)}
                        style={styles.transferPlayerHeroCrest}
                        url={player.clubCrestUrl}
                      />
                      <View style={styles.transferPlayerHeroIdentity}>
                        <AppText numberOfLines={1} style={[styles.transferPlayerHeroName, { fontSize: scale.fs(18), lineHeight: scale.fs(21) }]}>
                          {player.displayName}
                        </AppText>
                        <AppText numberOfLines={1} style={[styles.transferPlayerHeroRole, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                          {positionLongLabel(player.position)} - {formatPosition(player.position)} - {player.age} ans
                        </AppText>
                      </View>
                    </View>

                    <View style={[styles.transferPlayerTagRow, { gap: scale.s(5), marginTop: scale.s(7) }]}>
                      <AppText numberOfLines={1} style={[styles.transferPlayerTag, { borderColor: accent, color: accent, fontSize: scale.fs(6), lineHeight: scale.fs(8), paddingHorizontal: scale.s(7), paddingVertical: scale.s(3) }]}>
                        {player.sourceLabel}
                      </AppText>
                      <AppText numberOfLines={1} style={[styles.transferPlayerTag, { borderColor: 'rgba(145,185,225,0.28)', color: '#EAF3FF', fontSize: scale.fs(6), lineHeight: scale.fs(8), paddingHorizontal: scale.s(7), paddingVertical: scale.s(3) }]}>
                        {player.negotiationStatusLabel}
                      </AppText>
                      <AppText numberOfLines={1} style={[styles.transferPlayerTag, { borderColor: 'rgba(145,185,225,0.28)', color: '#C4D3E4', fontSize: scale.fs(6), lineHeight: scale.fs(8), paddingHorizontal: scale.s(7), paddingVertical: scale.s(3) }]}>
                        {player.arrivalLabel}
                      </AppText>
                    </View>
                  </View>
                </View>

                <View style={[styles.transferPlayerSection, { padding: scale.s(8) }]}>
                  <TransferSectionTitle label="Résumé marché" scale={scale} />
                  <View testID="transfer-player-summary-grid" style={[styles.transferPlayerInfoGrid, { gap: scale.s(6), marginTop: scale.s(7) }]}>
                    <TransferProfileTile accent={accent} icon={BriefcaseBusiness} label="Situation" scale={scale} value={player.sourceLabel} />
                    <TransferProfileTile accent={accent} icon={Clock3} label="Arrivée" scale={scale} value={player.arrivalLabel} />
                    <TransferProfileTile accent={accent} icon={UserPlus} label="Négociation" scale={scale} value={player.negotiationStatusLabel} />
                  </View>
                </View>

                <View style={[styles.transferPlayerSection, { padding: scale.s(8) }]}>
                  <TransferSectionTitle label="Contrat" scale={scale} />
                  <View testID="transfer-player-contract-grid" style={[styles.transferContractGrid, { gap: scale.s(7), marginTop: scale.s(7) }]}>
                    <TransferContractItem accent={accent} icon={CalendarDays} label="Fin de contrat" scale={scale} value={formatTransferContractDate(player.contractExpiresAt)} />
                    <TransferContractItem accent={accent} icon={WalletCards} label="Salaire" scale={scale} value={formatCompactMoney(player.salaryMinor)} />
                    <TransferContractItem accent={accent} icon={CircleDollarSign} label="Valeur" scale={scale} value={formatCompactMoney(player.valueMinor)} />
                    <TransferContractItem accent={accent} icon={FileSignature} label="Clause" scale={scale} value={player.releaseClauseMinor ? formatCompactMoney(player.releaseClauseMinor) : 'Libre'} />
                  </View>
                </View>

                <View style={[styles.transferPlayerSection, { padding: scale.s(8) }]}>
                  <TransferSectionTitle label="Profil" scale={scale} />
                  <View testID="transfer-player-profile-grid" style={[styles.transferPlayerInfoGrid, { gap: scale.s(6), marginTop: scale.s(7) }]}>
                    <TransferProfileTile accent={accent} icon={Target} label="Poste" scale={scale} value={`${positionLongLabel(player.position)} (${formatPosition(player.position)})`} />
                    <TransferProfileTile accent={accent} icon={UsersRound} label="Âge" scale={scale} value={`${player.age} ans`} />
                    <TransferProfileTile accent={accent} icon={Footprints} label="Pied fort" scale={scale} value={formatPreferredFoot(player.preferredFoot)} />
                    <TransferProfileTile accent={accent} icon={Smile} label="Club actuel" scale={scale} value={player.clubName ?? 'Sans club'} />
                  </View>
                </View>

                <View style={[styles.transferAttributesSection, { padding: scale.s(8) }]}>
                  <View style={styles.transferAttributesHeader}>
                    <AppText style={[styles.transferAttributesTitle, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
                      ATTRIBUTS CLÉS
                    </AppText>
                    <AppText style={[styles.transferAttributesMeta, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                      GEN {player.overall}
                    </AppText>
                  </View>
                  <View testID="transfer-player-attributes-grid" style={[styles.transferAttributesGrid, { gap: scale.s(7), marginTop: scale.s(7) }]}>
                    {attributes.map((group) => (
                      <TransferAttributeCard accent={accent} group={group} key={group.title} scale={scale} />
                    ))}
                  </View>
                </View>
              </View>
            </ScrollView>
            <View testID="transfer-player-action-bar" style={[styles.transferPlayerActionBar, { borderTopColor: 'rgba(145,185,225,0.18)', gap: scale.s(8), padding: scale.s(10) }]}>
              <AppText numberOfLines={1} style={[styles.financeMutedText, { flex: 1, fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                Vérifie le coût avant de lancer la discussion.
              </AppText>
              <Pressable
                accessibilityLabel={`Négocier ${player.displayName}`}
                accessibilityRole="button"
                onPress={() => onNegotiate(player)}
                style={({ pressed }) => [
                  styles.transferNegotiateButton,
                  { backgroundColor: accent, minHeight: scale.s(34), paddingHorizontal: scale.s(10) },
                  pressed && styles.pressedSoft,
                ]}>
                <UserPlus color="#061421" size={scale.s(13)} strokeWidth={2.8} />
                <AppText style={[styles.transferNegotiateText, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                  Négocier
                </AppText>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function TransferNegotiationsPanel({
  accent,
  myClubId,
  mode = 'active',
  negotiations,
  onOpen,
  scale,
  testID,
  title = 'Négociations en cours',
}: {
  accent: string;
  myClubId: string;
  mode?: 'active' | 'history';
  negotiations: TransferNegotiationView[];
  onOpen: (negotiation: TransferNegotiationView) => void;
  scale: GameScale;
  testID?: string;
  title?: string;
}) {
  const shownNegotiations = negotiations
    .filter((item) => mode === 'history' ? isNegotiationHistoryForClub(item, myClubId) : isNegotiationActiveForClub(item, myClubId))
    .slice(0, 4);
  const emptyLabel = mode === 'history'
    ? 'Aucun dossier terminé pour le moment.'
    : 'Aucune négociation active pour le moment.';

  return (
    <View testID={testID} style={[styles.transferNegotiationPanel, { padding: scale.s(8) }]}>
      <View style={styles.transferPanelHeader}>
        <View style={styles.financePanelTitleRow}>
          <Handshake color={accent} size={scale.s(14)} strokeWidth={2.8} />
          <AppText style={[styles.financePanelTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
            {title}
          </AppText>
        </View>
        <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
          {shownNegotiations.length}
        </AppText>
      </View>

      {shownNegotiations.length ? (
        <View style={[styles.transferNegotiationList, { gap: scale.s(6), marginTop: scale.s(7) }]}>
          {shownNegotiations.map((item) => {
            const readOnly = !isNegotiationOpenableForClub(item, myClubId);
            const tone = getNegotiationStatusTone(item.negotiation.status, accent);
            return (
              <Pressable
                accessibilityLabel={`Ouvrir négociation ${item.negotiation.player.displayName}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: readOnly }}
                disabled={readOnly}
                key={item.negotiation.id}
                onPress={readOnly ? undefined : () => onOpen(item)}
                style={({ pressed }) => [
                  styles.transferNegotiationRow,
                  { borderColor: tone, padding: scale.s(7) },
                  pressed && !readOnly && styles.pressedSoft,
                ]}>
                <View style={styles.transferNegotiationText}>
                  <AppText numberOfLines={1} style={[styles.sponsorName, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                    {item.negotiation.player.displayName}
                  </AppText>
                  <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                    {formatNegotiationDirectionLabel(item, myClubId)}
                  </AppText>
                  <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                    {formatCompactMoney(item.negotiation.transferFeeMinor)}
                  </AppText>
                </View>
                <AppText numberOfLines={1} style={[styles.transferNegotiationStatus, { color: tone, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                  {formatNegotiationStatusLabelForClub(item, myClubId)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <AppText style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10), marginTop: scale.s(6) }]}>
          {emptyLabel}
        </AppText>
      )}
    </View>
  );
}

function TransferNegotiationModal({
  accent,
  error,
  myClubId,
  negotiation,
  onBuyerOffer,
  onClose,
  onCreate,
  onSellerResponse,
  pending,
  player,
  scale,
  squadPlayers,
}: {
  accent: string;
  error: string | null;
  myClubId: string;
  negotiation: TransferNegotiationView | null;
  onBuyerOffer: (negotiationId: string, terms: TransferNegotiationTerms) => void;
  onClose: () => void;
  onCreate: (playerId: string, terms: TransferNegotiationTerms) => void;
  onSellerResponse: (negotiationId: string, decision: 'ACCEPT' | 'COUNTER' | 'REJECT', terms?: TransferNegotiationTerms) => void;
  pending: boolean;
  player: TransferMarketPlayer | null;
  scale: GameScale;
  squadPlayers: SquadPlayer[];
}) {
  const active = negotiation?.negotiation ?? null;
  const targetName = player?.displayName ?? active?.player.displayName ?? 'Joueur';
  const isTransfer = player?.source === 'LISTED_BY_CLUB' || active?.kind === 'TRANSFER';
  const isClubPhase = isTransfer && (!active || active.stage === 'CLUB');
  const isPlayerPhase = !isClubPhase;
  const waitingForClub = Boolean(active && active.buyerClubId === myClubId && active.status === 'WAITING_CLUB');
  const terminalStatus = Boolean(active && isTerminalNegotiationStatus(active.status));
  const sellerTurn = Boolean(
    active &&
    active.sellerClubId === myClubId &&
    active.kind === 'TRANSFER' &&
    active.stage === 'CLUB' &&
    active.status === 'WAITING_CLUB' &&
    !terminalStatus,
  );
  const sellerWaitingForBuyer = Boolean(
    active &&
    active.sellerClubId === myClubId &&
    active.kind === 'TRANSFER' &&
    active.stage === 'CLUB' &&
    active.status === 'CLUB_COUNTERED',
  );
  const waitingForPlayer = Boolean(active && active.buyerClubId === myClubId && active.status === 'WAITING_PLAYER');
  const buyerCanReply = Boolean(
    active &&
    active.buyerClubId === myClubId &&
    ['CLUB_COUNTERED', 'PLAYER_COUNTERED'].includes(active.status),
  );
  const needsPlayerContractOffer = Boolean(negotiation && isInitialPlayerContractOfferNeeded(negotiation));
  const activeStatusLabel = negotiation ? formatNegotiationStatusLabelForView(negotiation) : 'Nouvelle offre';
  const visible = Boolean(player || negotiation);
  const resetKey = player ? `player:${player.id}` : active ? `negotiation:${active.id}:${active.updatedAt}` : 'closed';
  const exchangeOptions = squadPlayers.filter((item) => item.id !== active?.playerId);
  const [transferFeeText, setTransferFeeText] = useState('');
  const [salaryText, setSalaryText] = useState('');
  const [signingBonusText, setSigningBonusText] = useState('');
  const [releaseClauseText, setReleaseClauseText] = useState('');
  const [yearsText, setYearsText] = useState('3');
  const [role, setRole] = useState<TransferNegotiationRole>('ROTATION');
  const [exchangePlayerId, setExchangePlayerId] = useState<string | null>(null);

  useEffect(() => {
    const defaults = buildNegotiationDraftDefaults(player, negotiation);
    setTransferFeeText(defaults.transferFeeText);
    setSalaryText(defaults.salaryText);
    setSigningBonusText(defaults.signingBonusText);
    setReleaseClauseText(defaults.releaseClauseText);
    setYearsText(defaults.yearsText);
    setRole(defaults.role);
    setExchangePlayerId(defaults.exchangePlayerId);
  }, [resetKey]);

  const exchangePlayer = exchangeOptions.find((item) => item.id === exchangePlayerId) ?? null;
  const terms = buildNegotiationTerms({
    exchangePlayerId,
    isTransfer,
    releaseClauseText,
    role,
    salaryText,
    signingBonusText,
    transferFeeText,
    yearsText,
  });
  const canSendBuyerOffer = Boolean((player && !waitingForClub) || buyerCanReply);
  const modalTitle = sellerTurn
    ? 'Réponse club vendeur'
    : sellerWaitingForBuyer
      ? 'Attente réponse acheteur'
      : isClubPhase
        ? 'Négociation club vendeur'
        : 'Négociation joueur';
  const phaseHint = sellerTurn
    ? 'Répondez à l’offre reçue: accepter, refuser ou demander mieux.'
    : sellerWaitingForBuyer
      ? 'Votre contre-proposition est envoyée. Attendez la réponse du club acheteur avant toute nouvelle action.'
    : terminalStatus && active
      ? `${formatNegotiationStatusLabel(active.status)}. Le dossier reste consultable dans l’historique.`
    : waitingForClub
      ? 'Offre envoyée au club vendeur. Elle apparaît maintenant dans les négociations en cours.'
    : waitingForPlayer
      ? `Proposition transmise au joueur. Réponse attendue ${formatNegotiationResponseDue(active?.responseDueAt ?? null)}.`
    : needsPlayerContractOffer
      ? 'Accord club obtenu. Proposez maintenant le salaire, la durée, le rôle, la prime et la clause au joueur.'
    : isClubPhase
      ? "D'abord l'accord du club vendeur: prix, échange et indemnité. Le contrat joueur arrive ensuite."
      : 'Discussion avec le joueur: salaire, rôle, durée, prime et clause.';
  const buyerActionLabel = player
    ? isClubPhase
      ? `Envoyer offre au club de ${targetName}`
      : `Envoyer offre au joueur de ${targetName}`
    : isClubPhase
      ? `Répondre au club de ${targetName}`
      : `Envoyer offre au joueur de ${targetName}`;
  const negotiationPlayer = player
    ? {
        age: player.age,
        displayName: player.displayName,
        marketValueMinor: player.valueMinor,
        overall: player.overall,
        position: player.position,
        potential: player.potential,
      }
    : active?.player ?? null;
  const sellerClubName = active?.sellerClub?.name ?? player?.clubName ?? 'Libre';
  const buyerClubName = active?.buyerClub.name ?? 'Votre club';
  const buyerClubMeta = active?.buyerClub
    ? `Budget ${formatCompactMoney(active.buyerClub.budgetMinor)}`
    : 'Club demandeur';
  const sellerClubMeta = active?.sellerClub
    ? `Effectif ${active.sellerClub.squadStrength} GEN`
    : player?.clubName
      ? 'Club vendeur'
      : 'Joueur libre';
  const transferOfferMinor = terms.transferFeeMinor && terms.transferFeeMinor > 0
    ? terms.transferFeeMinor
    : active?.transferFeeMinor ?? (player?.source === 'LISTED_BY_CLUB' ? player.valueMinor : 0);
  const exchangeLabel = exchangePlayer?.displayName ?? active?.exchangePlayer?.displayName ?? 'Aucun échange';
  const handleSellerCounter = () => {
    if (active) {
      onSellerResponse(active.id, 'COUNTER', terms);
    }
  };
  const actionContent = sellerTurn && active ? (
    <>
      <NegotiationActionButton accent={accent} disabled={pending} label={`Accepter ${targetName}`} onPress={() => onSellerResponse(active.id, 'ACCEPT')} scale={scale} />
      <NegotiationActionButton accent="#FF7F7F" disabled={pending} label={`Refuser ${targetName}`} onPress={() => onSellerResponse(active.id, 'REJECT')} scale={scale} secondary />
    </>
  ) : canSendBuyerOffer ? (
    <NegotiationActionButton
      accent={accent}
      disabled={pending}
      label={buyerActionLabel}
      onPress={() => {
        if (player) {
          onCreate(player.id, terms);
        } else if (active) {
          onBuyerOffer(active.id, terms);
        }
      }}
      scale={scale}
    />
  ) : null;

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.mailModalBackdrop}>
        {visible ? (
          <View testID="transfer-negotiation-modal" style={[styles.transferNegotiationModal, { borderColor: accent, padding: scale.s(10) }]}>
            <View style={styles.mailModalHeader}>
              <View style={styles.mailModalTitleBlock}>
                <AppText style={[styles.mailModalMeta, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                  {modalTitle}
                </AppText>
                <AppText numberOfLines={1} style={[styles.mailModalTitle, { fontSize: scale.fs(14), lineHeight: scale.fs(17) }]}>
                  {targetName}
                </AppText>
              </View>
              <Pressable accessibilityLabel="Fermer négociation transfert" accessibilityRole="button" onPress={onClose} style={styles.mailModalCloseButton}>
                <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.7} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={{ gap: scale.s(8), paddingBottom: scale.s(6) }} showsVerticalScrollIndicator={false} style={styles.transferNegotiationScroll}>
              {isClubPhase ? (
                <View testID="transfer-negotiation-club-shell" style={[styles.transferNegotiationClubShell, { gap: scale.s(8) }]}>
                  <View testID="transfer-negotiation-deal-card" style={[styles.transferNegotiationDealCard, { borderColor: accent, padding: scale.s(9) }]}>
                    <View style={styles.transferNegotiationDealHeader}>
                      <View style={[styles.transferNegotiationStageBadge, { backgroundColor: accent, paddingHorizontal: scale.s(8), paddingVertical: scale.s(4) }]}>
                        <AppText style={[styles.transferNegotiationStageBadgeText, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                          Accord club
                        </AppText>
                      </View>
                      <AppText numberOfLines={1} style={[styles.transferNegotiationHint, { color: '#C4D3E4', fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                          {activeStatusLabel}
                      </AppText>
                    </View>
                    <View style={styles.transferNegotiationDealBody}>
                      <View style={[styles.transferNegotiationPlayerRating, { borderColor: accent, height: scale.s(52), width: scale.s(52) }]}>
                        <AppText style={[styles.transferNegotiationRatingValue, { color: accent, fontSize: scale.fs(15), lineHeight: scale.fs(17) }]}>
                          {negotiationPlayer?.overall ?? '-'}
                        </AppText>
                        <AppText style={[styles.transferNegotiationRatingLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                          GEN
                        </AppText>
                      </View>
                      <View style={styles.transferNegotiationPlayerInfo}>
                        <AppText numberOfLines={1} style={[styles.transferNegotiationPlayerName, { fontSize: scale.fs(14), lineHeight: scale.fs(17) }]}>
                          {targetName}
                        </AppText>
                        <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                          {formatPosition(negotiationPlayer?.position ?? player?.position ?? 'CM')} - {negotiationPlayer?.age ?? player?.age ?? '-'} ans - POT {negotiationPlayer?.potential ?? player?.potential ?? '-'}
                        </AppText>
                      </View>
                      <View style={styles.transferNegotiationFeeBlock}>
                        <AppText style={[styles.transferProfileTileLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
                          Indemnité proposée
                        </AppText>
                        <AppText numberOfLines={1} style={[styles.transferNegotiationFeeValue, { color: accent, fontSize: scale.fs(11), lineHeight: scale.fs(13) }]}>
                          {transferOfferMinor > 0 ? formatCompactMoney(transferOfferMinor) : 'A définir'}
                        </AppText>
                      </View>
                    </View>
                  </View>

                  <View testID="transfer-negotiation-club-parties" style={[styles.transferNegotiationClubParties, { gap: scale.s(7) }]}>
                    <NegotiationClubPartyCard accent={accent} label="Acheteur" name={buyerClubName} note={buyerClubMeta} scale={scale} />
                    <View style={[styles.transferNegotiationHandshakeMark, { borderColor: accent, height: scale.s(30), width: scale.s(30) }]}>
                      <Handshake color={accent} size={scale.s(15)} strokeWidth={2.6} />
                    </View>
                    <NegotiationClubPartyCard accent={accent} label="Vendeur" name={sellerClubName} note={sellerClubMeta} scale={scale} />
                  </View>

                  <AppText style={[styles.transferNegotiationHint, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                    {phaseHint}
                  </AppText>

                  <View testID="transfer-negotiation-offer-grid" style={[styles.transferNegotiationOfferGrid, { gap: scale.s(7) }]}>
                    <NegotiationOfferTile accent={accent} icon={UsersRound} label="Joueur concerné" scale={scale} value={targetName} />
                    <NegotiationOfferTile accent={accent} icon={CircleDollarSign} label="Valeur estimée" scale={scale} value={formatCompactMoney(negotiationPlayer?.marketValueMinor ?? player?.valueMinor ?? 0)} />
                    <NegotiationOfferTile accent={accent} icon={WalletCards} label="Indemnité proposée" scale={scale} value={transferOfferMinor > 0 ? formatCompactMoney(transferOfferMinor) : 'A définir'} />
                    <NegotiationOfferTile accent={accent} icon={Handshake} label="Échange" scale={scale} value={exchangeLabel} />
                  </View>

                  <View style={[styles.transferNegotiationFormCard, { padding: scale.s(8) }]}>
                    <TransferSectionTitle label="Proposition au club" scale={scale} />
                    <View style={[styles.transferNegotiationFormGrid, { gap: scale.s(7), marginTop: scale.s(7) }]}>
                      <TransferNumberFilterInput
                        allowDecimal
                        label="Prix transfert"
                        onChangeText={setTransferFeeText}
                        placeholder="Prix transfert"
                        scale={scale}
                        value={transferFeeText}
                      />
                      {exchangeOptions.length ? (
                        <TransferSelectButton
                          accessibilityLabel="Changer joueur échange"
                          accent={accent}
                          label="Échange"
                          onPress={() => setExchangePlayerId(nextExchangePlayerId(exchangeOptions, exchangePlayerId))}
                          scale={scale}
                          value={exchangePlayer?.displayName ?? 'Aucun échange'}
                        />
                      ) : null}
                    </View>
                    {sellerTurn ? (
                      <View style={[styles.transferNegotiationInlineAction, { marginTop: scale.s(8) }]}>
                        <NegotiationActionButton
                          accent={accent}
                          disabled={pending}
                          label={`Confirmer la contre-proposition ${targetName}`}
                          onPress={handleSellerCounter}
                          scale={scale}
                        />
                      </View>
                    ) : null}
                  </View>
                </View>
              ) : (
                <>
                  <View style={[styles.transferNegotiationSummary, { padding: scale.s(8) }]}>
                    <TransferInfoPill accent={accent} label="Statut" scale={scale} value={activeStatusLabel} />
                    <TransferInfoPill accent={accent} label="Club" scale={scale} value={player?.clubName ?? active?.sellerClub?.name ?? 'Libre'} />
                    <TransferInfoPill accent={accent} label="Valeur" scale={scale} value={formatCompactMoney(player?.valueMinor ?? active?.player.marketValueMinor ?? 0)} />
                  </View>
                  <AppText style={[styles.transferNegotiationHint, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                    {phaseHint}
                  </AppText>

                  <View style={[styles.transferNegotiationFormGrid, { gap: scale.s(7) }]}>
                    {isPlayerPhase && !waitingForPlayer && !terminalStatus ? (
                      <>
                        <TransferNumberFilterInput label="Salaire saison" onChangeText={setSalaryText} placeholder="Salaire" scale={scale} value={salaryText} />
                        <TransferNumberFilterInput label="Prime signature" onChangeText={setSigningBonusText} placeholder="Prime" scale={scale} value={signingBonusText} />
                        <TransferNumberFilterInput label="Clause" onChangeText={setReleaseClauseText} placeholder="Clause" scale={scale} value={releaseClauseText} />
                        <TransferNumberFilterInput label="Années" onChangeText={setYearsText} placeholder="Années" scale={scale} value={yearsText} />
                        <TransferSelectButton
                          accessibilityLabel="Changer rôle négociation"
                          accent={accent}
                          label="Rôle"
                          onPress={() => setRole(nextTransferFilter(negotiationRoleOptions, role))}
                          scale={scale}
                          value={formatNegotiationRole(role)}
                        />
                      </>
                    ) : null}
                  </View>
                </>
              )}

              {exchangePlayer ? (
                <View style={[styles.transferExchangeBox, { padding: scale.s(8) }]}>
                  <FinanceInfoRow compact label="Joueur échangé" scale={scale} value={exchangePlayer.displayName} />
                  <FinanceInfoRow compact label="GEN / POT" scale={scale} value={`${exchangePlayer.overall}/${exchangePlayer.potential}`} />
                  <FinanceInfoRow compact label="Valeur estimée" scale={scale} value={formatCompactMoney(exchangePlayer.contract?.valueMinor ?? 0)} />
                </View>
              ) : null}

              {active ? (
                <View style={[styles.transferTimelineBox, { padding: scale.s(8) }]}>
                  <AppText style={[styles.financePanelTitle, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
                    Historique
                  </AppText>
                  {negotiation?.timeline.slice(-4).map((item) => (
                    <View key={item.id} style={styles.transferTimelineRow}>
                      <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                        {formatNegotiationActor(item.actor)} - {formatNegotiationDecision(item.decision)}
                      </AppText>
                      <AppText numberOfLines={2} style={[styles.transferTimelineMessage, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
                        {item.message}
                      </AppText>
                    </View>
                  ))}
                </View>
              ) : null}

              {error ? (
                <AppText style={[styles.financeErrorText, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                  {error}
                </AppText>
              ) : null}
            </ScrollView>
            {actionContent ? (
              <View testID="transfer-negotiation-action-dock" style={[styles.transferNegotiationActionDock, { borderTopColor: `${accent}55`, gap: scale.s(7), paddingTop: scale.s(8) }]}>
                {actionContent}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function NegotiationClubPartyCard({
  accent,
  label,
  name,
  note,
  scale,
}: {
  accent: string;
  label: string;
  name: string;
  note: string;
  scale: GameScale;
}) {
  return (
    <View style={[styles.transferNegotiationClubParty, { padding: scale.s(8) }]}>
      <AppText style={[styles.transferProfileTileLabel, { color: accent, fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
        {label}
      </AppText>
      <AppText numberOfLines={1} style={[styles.transferNegotiationClubName, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
        {name}
      </AppText>
      <AppText numberOfLines={1} style={[styles.financeMutedText, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
        {note}
      </AppText>
    </View>
  );
}

function NegotiationOfferTile({
  accent,
  icon: Icon,
  label,
  scale,
  value,
}: {
  accent: string;
  icon: TransferIcon;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.transferNegotiationOfferTile, { padding: scale.s(7) }]}>
      <View style={styles.transferProfileTileLabelRow}>
        <Icon color="#AEBAD0" size={scale.s(11)} strokeWidth={2.4} />
        <AppText numberOfLines={1} style={[styles.transferProfileTileLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
          {label}
        </AppText>
      </View>
      <AppText numberOfLines={1} style={[styles.transferNegotiationOfferValue, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {value}
      </AppText>
    </View>
  );
}

function NegotiationActionButton({
  accent,
  disabled,
  label,
  onPress,
  scale,
  secondary,
}: {
  accent: string;
  disabled: boolean;
  label: string;
  onPress: () => void;
  scale: GameScale;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        secondary ? styles.mailSecondaryAction : styles.mailPrimaryAction,
        secondary ? { borderColor: accent } : { backgroundColor: accent },
        { minHeight: scale.s(31) },
        disabled && styles.disabledAction,
        pressed && styles.pressedSoft,
      ]}>
      <Handshake color={secondary ? accent : '#061421'} size={scale.s(13)} strokeWidth={2.8} />
      <AppText
        style={[
          secondary ? styles.mailSecondaryActionText : styles.mailPrimaryActionText,
          secondary && { color: accent },
          { fontSize: scale.fs(8), lineHeight: scale.fs(10) },
        ]}>
        {label}
      </AppText>
    </Pressable>
  );
}

type TransferIcon = typeof CalendarDays;

type TransferAttributeGroup = {
  icon: TransferIcon;
  lines: Array<{ label: string; value: number }>;
  title: string;
};

function TransferSectionTitle({ label, scale }: { label: string; scale: GameScale }) {
  return (
    <View style={styles.transferPlayerSectionTitleRow}>
      <View style={styles.transferPlayerSectionMark} />
      <AppText style={[styles.transferAttributesTitle, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
        {label}
      </AppText>
    </View>
  );
}

function TransferProfileTile({
  accent,
  icon: Icon,
  label,
  scale,
  value,
}: {
  accent: string;
  icon: TransferIcon;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.transferProfileTile, { padding: scale.s(7) }]}>
      <View style={styles.transferProfileTileLabelRow}>
        <Icon color="#AEBAD0" size={scale.s(12)} strokeWidth={2.4} />
        <AppText numberOfLines={1} style={[styles.transferProfileTileLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
          {label}
        </AppText>
      </View>
      <AppText numberOfLines={1} style={[styles.transferProfileTileValue, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {value}
      </AppText>
    </View>
  );
}

function TransferDetailMetric({
  accent,
  icon: Icon,
  label,
  scale,
  value,
}: {
  accent: string;
  icon: TransferIcon;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.transferDetailMetric, { padding: scale.s(6) }]}>
      <Icon color="#AEBAD0" size={scale.s(13)} strokeWidth={2.4} />
      <AppText numberOfLines={1} style={[styles.transferDetailMetricLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
        {label}
      </AppText>
      <AppText numberOfLines={1} style={[styles.transferDetailMetricValue, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {value}
      </AppText>
    </View>
  );
}

function TransferContractItem({
  accent,
  icon: Icon,
  label,
  scale,
  value,
}: {
  accent: string;
  icon: TransferIcon;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.transferContractItem, { padding: scale.s(7) }]}>
      <Icon color="#AEBAD0" size={scale.s(12)} strokeWidth={2.4} />
      <AppText style={[styles.transferContractLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
        {label}
      </AppText>
      <AppText numberOfLines={1} style={[styles.transferContractValue, { color: accent, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
        {value}
      </AppText>
    </View>
  );
}

function TransferAttributeCard({
  accent,
  group,
  scale,
}: {
  accent: string;
  group: TransferAttributeGroup;
  scale: GameScale;
}) {
  const Icon = group.icon;

  return (
    <View style={[styles.transferAttributeCard, { padding: scale.s(7) }]}>
      <View style={styles.transferAttributeTitleRow}>
        <View style={[styles.transferAttributeIcon, { height: scale.s(20), width: scale.s(20) }]}>
          <Icon color={accent} size={scale.s(12)} strokeWidth={2.5} />
        </View>
        <AppText style={[styles.transferAttributeCardTitle, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          {group.title}
        </AppText>
      </View>
      {group.lines.map((line) => (
        <View key={line.label} style={[styles.transferAttributeLine, { marginTop: scale.s(5) }]}>
          <View style={styles.transferAttributeLabelRow}>
            <AppText style={[styles.transferAttributeLabel, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
              {line.label}
            </AppText>
            <AppText style={[styles.transferAttributeValue, { color: accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
              {line.value}
            </AppText>
          </View>
          <View style={[styles.transferAttributeTrack, { height: scale.s(4) }]}>
            <View style={[styles.transferAttributeFill, { backgroundColor: accent, width: `${clampPercent(line.value)}%` }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

function buildTransferAttributeGroups(player: TransferMarketPlayer): TransferAttributeGroup[] {
  return [
    {
      icon: Target,
      lines: [
        { label: 'Technique', value: player.attributes.technique },
        { label: 'Dribbles', value: player.attributes.dribbling },
        { label: 'Passes', value: player.attributes.passing },
        { label: 'Finition', value: player.attributes.finishing },
        { label: 'Centres', value: player.attributes.crossing },
        { label: 'Coups francs', value: player.attributes.setPieces },
      ],
      title: 'Technique',
    },
    {
      icon: Zap,
      lines: [
        { label: 'Vitesse', value: player.attributes.pace },
        { label: 'Endurance', value: player.attributes.stamina },
        { label: 'Force', value: player.attributes.strength },
        { label: 'Agilité', value: player.attributes.agility },
        { label: 'Jeu de tête', value: player.attributes.heading },
      ],
      title: 'Physique',
    },
    {
      icon: Smile,
      lines: [
        { label: 'Vision', value: player.attributes.vision },
        { label: 'Décisions', value: player.attributes.decisions },
        { label: 'Activité', value: player.attributes.workRate },
        { label: 'Leadership', value: player.attributes.leadership },
        { label: 'Placement', value: player.attributes.positioning },
      ],
      title: 'Mental',
    },
    {
      icon: ShieldCheck,
      lines: [
        { label: 'Tacles', value: player.attributes.tackling },
        { label: 'Réflexes', value: player.attributes.reflexes },
        { label: 'Prise de balle', value: player.attributes.handling },
      ],
      title: 'Gardien',
    },
  ];
}

type FinanceGuidance = NonNullable<FinanceOffice['guidance']>;
type FinanceRange = FinanceGuidance['ticketBounds']['championship'];
type FinanceTicketKey = keyof FinanceTicketSettings;
type FinanceBonusKey = keyof FinanceMatchBonuses;

function FinanceDashboard({
  accent,
  club,
  facilities,
  finance,
  onChooseSponsor,
  onSaveBonuses,
  onSaveTickets,
  pendingBonusSave,
  pendingSponsorId,
  pendingTicketSave,
  scale,
  sponsorError,
}: {
  accent: string;
  club: Club | null;
  facilities: FacilitiesOffice | null;
  finance: FinanceOffice | null;
  onChooseSponsor: (sponsorId: string) => void;
  onSaveBonuses: (draft: FinanceMatchBonuses) => void;
  onSaveTickets: (draft: FinanceTicketSettings) => void;
  pendingBonusSave: boolean;
  pendingSponsorId: string | null;
  pendingTicketSave: boolean;
  scale: GameScale;
  sponsorError: string | null;
}) {
  const [ticketDraft, setTicketDraft] = useState<FinanceTicketSettings | null>(finance?.ticketSettings ?? null);
  const [bonusDraft, setBonusDraft] = useState<FinanceMatchBonuses | null>(finance?.matchBonuses ?? null);
  const economy = club?.economySummary;
  const accounting = finance?.accounting;
  const guidance = finance?.guidance ?? buildFallbackFinanceGuidance(finance, club, facilities);
  const budgetMinor = accounting?.budgetMinor ?? economy?.budgetMinor ?? club?.budgetMinor ?? 0;
  const projectedNetMinor = accounting?.projectedNetAfterSeasonSalaryMinor ?? economy?.netBalanceMinor ?? 0;
  const activeSponsorId = finance?.sponsors.current?.id ?? null;
  const sponsorContractLocked = finance?.sponsors.contractLocked ?? false;
  const sponsorOffers = finance?.sponsors.availableOffers ?? [];
  const facilityRows = [...(facilities?.facilities ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).slice(0, 4);
  const activeCupKey = finance?.activeCupTicket.key ?? 'wilayaCupTicketPriceMinor';
  const activeCupRange = activeCupKey === 'algeriaCupTicketPriceMinor'
    ? guidance.ticketBounds.algeriaCup
    : guidance.ticketBounds.wilayaCup;
  const activeCupRewardMinor = getActiveCupRewardMinor(finance, guidance);

  useEffect(() => {
    if (finance?.ticketSettings) {
      setTicketDraft(finance.ticketSettings);
    }
  }, [
    finance?.ticketSettings?.algeriaCupTicketPriceMinor,
    finance?.ticketSettings?.championshipTicketPriceMinor,
    finance?.ticketSettings?.wilayaCupTicketPriceMinor,
  ]);

  useEffect(() => {
    if (finance?.matchBonuses) {
      setBonusDraft(finance.matchBonuses);
    }
  }, [finance?.matchBonuses?.drawBonusMinor, finance?.matchBonuses?.winBonusMinor]);

  const confirmSponsorChoice = (sponsor: FinanceSponsorOffer) => {
    const sponsorImpactMinor = Math.max(0, sponsor.seasonIncomeMinor - (accounting?.projectedSponsorIncomeMinor ?? 0));
    Alert.alert(
      `Signer ${sponsor.name}`,
      [
        `Budget après signature: ${formatCompactMoney(budgetMinor + sponsor.signingBonusMinor)}`,
        `Revenu sponsor saison: ${formatCompactMoney(sponsor.seasonIncomeMinor)}`,
        `Prévision saison estimée: ${formatSignedMoney(projectedNetMinor + sponsorImpactMinor)}`,
        'Le sponsor restera verrouillé jusqu’à la fin de saison.',
      ].join('\n'),
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Confirmer', onPress: () => onChooseSponsor(sponsor.id) },
      ],
    );
  };

  const confirmTicketSave = (draft: FinanceTicketSettings) => {
    const currentPrice = finance?.ticketSettings.championshipTicketPriceMinor ?? draft.championshipTicketPriceMinor;
    const currentIncomeMinor = estimateFinanceTicketIncome(club, currentPrice);
    const nextIncomeMinor = estimateFinanceTicketIncome(club, draft.championshipTicketPriceMinor);
    Alert.alert(
      'Enregistrer tarifs',
      [
        `Recette domicile estimée: ${formatCompactMoney(nextIncomeMinor)} par match championnat`,
        `Impact vs tarif actuel: ${formatSignedMoney(nextIncomeMinor - currentIncomeMinor)} par match`,
        `Prix coupe actif: ${formatTicket(draft[activeCupKey])}`,
      ].join('\n'),
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Confirmer', onPress: () => onSaveTickets(draft) },
      ],
    );
  };

  const confirmBonusSave = (draft: FinanceMatchBonuses) => {
    const currentWinBonus = finance?.matchBonuses.winBonusMinor ?? draft.winBonusMinor;
    const currentDrawBonus = finance?.matchBonuses.drawBonusMinor ?? draft.drawBonusMinor;
    Alert.alert(
      'Enregistrer primes',
      [
        `Coût si victoire: ${formatCompactMoney(draft.winBonusMinor)} par match gagné`,
        `Coût si nul: ${formatCompactMoney(draft.drawBonusMinor)} par match nul`,
        `Impact victoire: ${formatSignedMoney(-(draft.winBonusMinor - currentWinBonus))}`,
        `Impact nul: ${formatSignedMoney(-(draft.drawBonusMinor - currentDrawBonus))}`,
      ].join('\n'),
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Confirmer', onPress: () => onSaveBonuses(draft) },
      ],
    );
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.financeScrollContent, { gap: scale.s(8), paddingBottom: scale.s(12) }]}
      showsVerticalScrollIndicator={false}
      style={styles.scroll}
      testID="finance-dashboard">
      <View style={[styles.financeSummaryGrid, { gap: scale.s(7) }]}>
        <FinanceMiniCard
          accent={accent}
          detail="argent en caisse"
          icon={WalletCards}
          label="Budget actuel"
          scale={scale}
          value={formatCompactMoney(budgetMinor)}
        />
        <FinanceMiniCard
          accent="#63D6FF"
          detail="à ne pas dépenser"
          icon={ShieldCheck}
          label="Réserve à garder"
          scale={scale}
          value={formatCompactMoney(guidance.transferPlan.safetyReserveMinor)}
        />
        <FinanceMiniCard
          accent="#F9C840"
          detail={`max ${guidance.transferPlan.maxSuggestedSignings} joueurs`}
          icon={UsersRound}
          label="Budget transfert"
          scale={scale}
          value={formatCompactMoney(guidance.transferPlan.safeTransferBudgetMinor)}
        />
        <FinanceMiniCard
          accent={projectedNetMinor >= 0 ? '#99E600' : '#FF7F7F'}
          detail="fin de saison prévue"
          icon={TrendingUp}
          label="Prévision saison"
          scale={scale}
          value={formatSignedMoney(projectedNetMinor)}
        />
      </View>

      <View style={[styles.financePanel, { gap: scale.s(7), padding: scale.s(9) }]}>
        <FinancePanelTitle accent={accent} icon={Calculator} scale={scale} title="Lecture rapide" />
        <FinanceInfoRow label="Budget actuel" scale={scale} value={formatCompactMoney(budgetMinor)} detail="trésorerie disponible aujourd'hui" />
        <FinanceInfoRow label="Réserve à garder" scale={scale} value={formatCompactMoney(guidance.transferPlan.safetyReserveMinor)} detail="salaires + maintenance à protéger" />
        <FinanceInfoRow label="Budget transfert" scale={scale} value={formatCompactMoney(guidance.transferPlan.safeTransferBudgetMinor)} detail="montant prudent pour recruter" />
        <FinanceInfoRow
          detail="revenus prévus moins charges et salaires"
          label="Prévision saison"
          scale={scale}
          tone={projectedNetMinor >= 0 ? '#99E600' : '#FF7F7F'}
          value={formatSignedMoney(projectedNetMinor)}
        />
      </View>

      <View style={[styles.financePanel, { gap: scale.s(8), padding: scale.s(9) }]}>
        <FinancePanelTitle accent={accent} icon={Handshake} scale={scale} title="Choisir un sponsor" />
        {finance?.sponsors.current ? (
          <FinanceInfoRow
            detail={finance.sponsors.contractExpiresAt ? `jusqu'au ${formatShortDate(finance.sponsors.contractExpiresAt)}` : 'contrat actif'}
            label="Sponsor actif"
            scale={scale}
            tone={accent}
            value={finance.sponsors.current.name}
          />
        ) : null}
        {sponsorError ? (
          <AppText style={[styles.financeErrorText, { fontSize: scale.fs(8), lineHeight: scale.fs(11) }]}>
            {sponsorError}
          </AppText>
        ) : null}
        <View style={[styles.sponsorGrid, { gap: scale.s(7) }]}>
          {sponsorOffers.length > 0 ? (
            sponsorOffers.map((sponsor) => (
              <SponsorOfferCard
                active={activeSponsorId === sponsor.id}
                accent={accent}
                contractLocked={sponsorContractLocked}
                key={sponsor.id}
                onChoose={() => confirmSponsorChoice(sponsor)}
                pending={pendingSponsorId === sponsor.id}
                scale={scale}
                sponsor={sponsor}
              />
            ))
          ) : (
            <AppText style={[styles.financeMutedText, { fontSize: scale.fs(8), lineHeight: scale.fs(11) }]}>
              Aucune offre sponsor disponible pour le moment.
            </AppText>
          )}
        </View>
      </View>

      {ticketDraft ? (
        <View style={[styles.financePanel, { gap: scale.s(8), padding: scale.s(9) }]}>
          <FinancePanelTitle accent={accent} icon={Ticket} scale={scale} title="Tarifs billetterie" />
          <View style={[styles.financeControlGrid, { gap: scale.s(7) }]}>
            <FinanceNumberControl
              accent={accent}
              accessibilityName="prix billet championnat finance"
              label="Championnat"
              onChange={(delta) =>
                setTicketDraft(updateFinanceTicketDraft(ticketDraft, 'championshipTicketPriceMinor', delta, guidance.ticketBounds.championship))
              }
              range={guidance.ticketBounds.championship}
              scale={scale}
              step={10}
              value={ticketDraft.championshipTicketPriceMinor}
              valueLabel={formatTicket(ticketDraft.championshipTicketPriceMinor)}
            />
            <FinanceNumberControl
              accent={accent}
              accessibilityName={`prix billet ${finance?.activeCupTicket.label ?? 'coupe'} finance`}
              label={finance?.activeCupTicket.label ?? 'Coupe'}
              onChange={(delta) => {
                setTicketDraft(updateFinanceTicketDraft(ticketDraft, activeCupKey, delta, activeCupRange));
              }}
              range={activeCupRange}
              scale={scale}
              step={10}
              value={ticketDraft[activeCupKey]}
              valueLabel={formatTicket(ticketDraft[activeCupKey])}
            />
          </View>
          <FinanceActionButton
            accent={accent}
            disabled={pendingTicketSave}
            icon={Save}
            label={pendingTicketSave ? 'Enregistrement...' : 'Enregistrer tarifs'}
            onPress={() => confirmTicketSave(ticketDraft)}
            scale={scale}
          />
        </View>
      ) : null}

      {bonusDraft ? (
        <View style={[styles.financePanel, { gap: scale.s(8), padding: scale.s(9) }]}>
          <FinancePanelTitle accent={accent} icon={Calculator} scale={scale} title="Primes de match" />
          <View style={[styles.financeControlGrid, { gap: scale.s(7) }]}>
            <FinanceNumberControl
              accent={accent}
              accessibilityName="prime victoire finance"
              label="Victoire"
              onChange={(delta) => setBonusDraft(updateFinanceBonusDraft(bonusDraft, 'winBonusMinor', delta, guidance.matchBonusBounds.win))}
              range={guidance.matchBonusBounds.win}
              scale={scale}
              step={1_000}
              value={bonusDraft.winBonusMinor}
              valueLabel={formatCompactMoney(bonusDraft.winBonusMinor)}
            />
            <FinanceNumberControl
              accent={accent}
              accessibilityName="prime nul finance"
              label="Nul"
              onChange={(delta) => setBonusDraft(updateFinanceBonusDraft(bonusDraft, 'drawBonusMinor', delta, guidance.matchBonusBounds.draw))}
              range={guidance.matchBonusBounds.draw}
              scale={scale}
              step={1_000}
              value={bonusDraft.drawBonusMinor}
              valueLabel={formatCompactMoney(bonusDraft.drawBonusMinor)}
            />
          </View>
          <FinanceActionButton
            accent={accent}
            disabled={pendingBonusSave}
            icon={Save}
            label={pendingBonusSave ? 'Enregistrement...' : 'Enregistrer primes'}
            onPress={() => confirmBonusSave(bonusDraft)}
            scale={scale}
          />
        </View>
      ) : null}

      <View style={[styles.financeTwoColumn, { gap: scale.s(8) }]}>
        <View style={[styles.financePanel, styles.financeHalfPanel, { gap: scale.s(7), padding: scale.s(9) }]}>
          <FinancePanelTitle accent={accent} icon={Wrench} scale={scale} title="Charges et installations" />
          <FinanceInfoRow label="Salaires saison" scale={scale} value={formatCompactMoney(accounting?.seasonSalaryDueMinor ?? economy?.monthlySalaryBill ?? 0)} />
          <FinanceInfoRow label="Maintenance" scale={scale} value={formatCompactMoney(accounting?.maintenanceMinor ?? facilities?.maintenanceMinor ?? economy?.maintenanceMinor ?? 0)} />
          <FinanceInfoRow label="Sponsor projeté" scale={scale} tone="#99E600" value={formatCompactMoney(accounting?.projectedSponsorIncomeMinor ?? economy?.sponsorIncomeMinor ?? 0)} />
          <FinanceInfoRow label="Recette stade" scale={scale} tone="#99E600" value={formatCompactMoney(accounting?.projectedStadiumIncomeMinor ?? economy?.stadiumIncomeMinor ?? 0)} />
          {facilityRows.map((facility) => (
            <FinanceInfoRow
              detail={`niveau ${facility.level}`}
              key={facility.type}
              label={facility.label}
              scale={scale}
              value={facility.upgradeCostMinor === null ? 'Max' : formatCompactMoney(facility.upgradeCostMinor)}
            />
          ))}
        </View>

        <View style={[styles.financePanel, styles.financeHalfPanel, { gap: scale.s(7), padding: scale.s(9) }]}>
          <FinancePanelTitle accent={accent} icon={Trophy} scale={scale} title="Primes titres et coupes" />
          <FinanceInfoRow label="Champion" scale={scale} tone="#99E600" value={formatCompactMoney(guidance.rewards.championMinor)} />
          <FinanceInfoRow label="2e place" scale={scale} value={formatCompactMoney(guidance.rewards.runnerUpMinor)} />
          <FinanceInfoRow label="3e place" scale={scale} value={formatCompactMoney(guidance.rewards.thirdPlaceMinor)} />
          <FinanceInfoRow label="Accession" scale={scale} tone="#99E600" value={formatCompactMoney(guidance.rewards.promotionMinor)} />
          <FinanceInfoRow label={finance?.activeCupTicket.label ?? 'Coupe active'} scale={scale} tone="#99E600" value={formatCompactMoney(activeCupRewardMinor)} />
        </View>
      </View>

      <View style={[styles.financePanel, { gap: scale.s(7), padding: scale.s(9) }]}>
        <FinancePanelTitle accent={accent} icon={CalendarDays} scale={scale} title="Journal récent" />
        {(finance?.recentTransactions ?? []).length > 0 ? (
          finance!.recentTransactions.slice(0, 5).map((transaction) => (
            <FinanceInfoRow
              detail={formatShortDate(transaction.createdAt)}
              key={transaction.id}
              label={transaction.label}
              scale={scale}
              tone={transaction.amountMinor >= 0 ? '#99E600' : '#FF7F7F'}
              value={formatSignedMoney(transaction.amountMinor)}
            />
          ))
        ) : (
          <FinanceInfoRow detail="aucune écriture récente" label="Journal" scale={scale} value="Vide" />
        )}
      </View>
    </ScrollView>
  );
}

function FinancePanelTitle({
  accent,
  icon: Icon,
  scale,
  title,
}: {
  accent: string;
  icon: ModuleIcon;
  scale: GameScale;
  title: string;
}) {
  return (
    <View style={styles.financePanelTitleRow}>
      <Icon color={accent} size={scale.s(14)} strokeWidth={2.8} />
      <AppText style={[styles.financePanelTitle, { fontSize: scale.fs(11), lineHeight: scale.fs(13) }]}>
        {title}
      </AppText>
    </View>
  );
}

function FinanceMiniCard({
  accent,
  detail,
  icon: Icon,
  label,
  scale,
  value,
}: {
  accent: string;
  detail: string;
  icon: ModuleIcon;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.financeMiniCard, { borderColor: accent, minHeight: scale.s(55), padding: scale.s(8) }]}>
      <View style={styles.financeMiniHeader}>
        <Icon color={accent} size={scale.s(13)} strokeWidth={2.7} />
        <AppText numberOfLines={1} style={[styles.financeMiniLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          {label}
        </AppText>
      </View>
      <AppText numberOfLines={1} style={[styles.financeMiniValue, { color: accent, fontSize: scale.fs(13), lineHeight: scale.fs(16) }]}>
        {value}
      </AppText>
      <AppText numberOfLines={1} style={[styles.financeMiniDetail, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
        {detail}
      </AppText>
    </View>
  );
}

function SponsorOfferCard({
  accent,
  active,
  contractLocked,
  onChoose,
  pending,
  scale,
  sponsor,
}: {
  accent: string;
  active: boolean;
  contractLocked: boolean;
  onChoose: () => void;
  pending: boolean;
  scale: GameScale;
  sponsor: FinanceSponsorOffer;
}) {
  const visual = getSponsorVisual(sponsor);
  const isPerformance = sponsor.contractType === 'WIN_BONUS';

  return (
    <View style={[styles.sponsorCard, { borderColor: active ? accent : 'rgba(145,185,225,0.32)', minHeight: scale.s(118), padding: scale.s(8) }]}>
      <View style={styles.sponsorTopRow}>
        <SponsorLogo scale={scale} sponsorId={sponsor.id} visual={visual} />
        <View style={styles.sponsorTitleBlock}>
          <AppText numberOfLines={1} style={[styles.sponsorName, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
            {sponsor.name}
          </AppText>
          <AppText numberOfLines={1} style={[styles.sponsorType, { color: visual.text, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
            {sponsor.payoutLabel ?? getSponsorPayoutLabel(sponsor)}
          </AppText>
        </View>
      </View>
      <AppText numberOfLines={2} style={[styles.sponsorDescription, { fontSize: scale.fs(7), lineHeight: scale.fs(10) }]}>
        {sponsor.description ?? getSponsorFallbackDescription(sponsor)}
      </AppText>
      <View style={[styles.sponsorNumbers, { gap: scale.s(4) }]}>
        <FinanceInfoRow
          compact
          label={isPerformance ? 'Projection saison' : 'Revenu saison'}
          scale={scale}
          tone="#99E600"
          value={formatCompactMoney(sponsor.seasonIncomeMinor)}
        />
        <FinanceInfoRow
          compact
          label={isPerformance ? 'Par victoire' : sponsor.contractType === 'WEEKLY' ? 'Par semaine' : 'Garanti'}
          scale={scale}
          value={formatCompactMoney(isPerformance ? sponsor.winBonusMinor ?? 0 : sponsor.recurringIncomeMinor || sponsor.guaranteedIncomeMinor || sponsor.seasonIncomeMinor)}
        />
        <FinanceInfoRow compact label="Signature" scale={scale} value={formatCompactMoney(sponsor.signingBonusMinor)} />
      </View>
      <Pressable
        accessibilityLabel={active ? `${sponsor.name} actif` : `Signer ${sponsor.name}`}
        accessibilityRole="button"
        disabled={active || pending || contractLocked}
        onPress={onChoose}
        style={({ pressed }) => [
          styles.sponsorButton,
          { backgroundColor: active ? 'rgba(153,230,0,0.2)' : accent, minHeight: scale.s(25) },
          (active || pending || contractLocked) && styles.disabledAction,
          pressed && styles.pressedSoft,
        ]}>
        <AppText style={[styles.sponsorButtonText, { color: active ? accent : '#061421', fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          {active ? 'Actif' : pending ? 'Signature...' : contractLocked ? 'Verrouillé' : 'Signer'}
        </AppText>
      </Pressable>
    </View>
  );
}

function SponsorLogo({
  scale,
  sponsorId,
  visual,
}: {
  scale: GameScale;
  sponsorId: string;
  visual: ReturnType<typeof getSponsorVisual>;
}) {
  const source = sponsorLogoSources[sponsorId as keyof typeof sponsorLogoSources];

  return (
    <View style={[styles.sponsorLogo, { backgroundColor: visual.background, borderColor: visual.border, height: scale.s(42), width: scale.s(54) }]}>
      {source ? (
        <Image
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          source={source}
          style={{ height: scale.s(36), width: scale.s(48) }}
          testID={`sponsor-logo-${sponsorId.toLowerCase()}`}
        />
      ) : (
        <AppText style={[styles.sponsorLogoText, { color: visual.text, fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          {sponsorId.slice(0, 2)}
        </AppText>
      )}
    </View>
  );
}

function FinanceNumberControl({
  accent,
  accessibilityName,
  label,
  onChange,
  range,
  scale,
  step,
  valueLabel,
}: {
  accent: string;
  accessibilityName: string;
  label: string;
  onChange: (delta: number) => void;
  range: FinanceRange;
  scale: GameScale;
  step: number;
  value: number;
  valueLabel: string;
}) {
  return (
    <View style={[styles.financeControl, { minHeight: scale.s(60), padding: scale.s(7) }]}>
      <View style={styles.financeControlHeader}>
        <AppText numberOfLines={1} style={[styles.financeControlLabel, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
          {label}
        </AppText>
        <AppText numberOfLines={1} style={[styles.financeControlRange, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
          {formatCompactRange(range)}
        </AppText>
      </View>
      <View style={styles.financeStepper}>
        <FinanceStepButton
          accessibilityLabel={`Diminuer ${accessibilityName}`}
          accent={accent}
          icon={Minus}
          onPress={() => onChange(-step)}
          scale={scale}
        />
        <AppText numberOfLines={1} style={[styles.financeControlValue, { color: accent, fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
          {valueLabel}
        </AppText>
        <FinanceStepButton
          accessibilityLabel={`Augmenter ${accessibilityName}`}
          accent={accent}
          icon={Plus}
          onPress={() => onChange(step)}
          scale={scale}
        />
      </View>
    </View>
  );
}

function FinanceStepButton({
  accent,
  accessibilityLabel,
  icon: Icon,
  onPress,
  scale,
}: {
  accent: string;
  accessibilityLabel: string;
  icon: ModuleIcon;
  onPress: () => void;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.financeStepButton,
        { borderColor: accent, height: scale.s(22), width: scale.s(22) },
        pressed && styles.pressedSoft,
      ]}>
      <Icon color={accent} size={scale.s(12)} strokeWidth={3} />
    </Pressable>
  );
}

function FinanceActionButton({
  accent,
  disabled,
  icon: Icon,
  label,
  onPress,
  scale,
}: {
  accent: string;
  disabled: boolean;
  icon: ModuleIcon;
  label: string;
  onPress: () => void;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.financeActionButton,
        { backgroundColor: accent, minHeight: scale.s(28) },
        disabled && styles.disabledAction,
        pressed && styles.pressedSoft,
      ]}>
      <Icon color="#061421" size={scale.s(13)} strokeWidth={3} />
      <AppText style={[styles.financeActionText, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>{label}</AppText>
    </Pressable>
  );
}

function FinanceInfoRow({
  compact,
  detail,
  label,
  scale,
  tone,
  value,
}: {
  compact?: boolean;
  detail?: string;
  label: string;
  scale: GameScale;
  tone?: string;
  value: string;
}) {
  return (
    <View style={[styles.financeInfoRow, compact && styles.financeInfoRowCompact]}>
      <View style={styles.financeInfoText}>
        <AppText numberOfLines={1} style={[styles.financeInfoLabel, { fontSize: scale.fs(compact ? 6 : 7), lineHeight: scale.fs(compact ? 8 : 9) }]}>
          {label}
        </AppText>
        {detail ? (
          <AppText numberOfLines={1} style={[styles.financeInfoDetail, { fontSize: scale.fs(6), lineHeight: scale.fs(8) }]}>
            {detail}
          </AppText>
        ) : null}
      </View>
      <AppText numberOfLines={1} style={[styles.financeInfoValue, { color: tone ?? '#EAF3FF', fontSize: scale.fs(compact ? 7 : 8), lineHeight: scale.fs(compact ? 9 : 10) }]}>
        {value}
      </AppText>
    </View>
  );
}

function InboxMessageModal({
  item,
  onClose,
  onNavigate,
  onRespond,
  responding,
  scale,
}: {
  item: ManagerInboxItem | null;
  onClose: () => void;
  onNavigate?: (item: ManagerInboxItem) => void;
  onRespond: (messageId: string, action: ManagerInboxResponseAction) => void;
  responding: boolean;
  scale: GameScale;
}) {
  const choices = item ? getInboxResponseChoices(item) : [];

  return (
    <Modal animationType="fade" transparent visible={Boolean(item)} onRequestClose={onClose}>
      <View style={styles.mailModalBackdrop}>
        {item ? (
          <View testID="manager-inbox-message-modal" style={[styles.mailModalCard, { maxWidth: scale.s(500), padding: scale.s(11) }]}>
            <View style={styles.mailModalHeader}>
              <View style={styles.mailModalTitleBlock}>
                <AppText numberOfLines={1} style={[styles.mailModalTitle, { fontSize: scale.fs(14), lineHeight: scale.fs(17) }]}>
                  {item.title}
                </AppText>
                <AppText numberOfLines={1} style={[styles.mailModalMeta, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
                  {formatInboxCategory(item.category)} - {item.source} - {formatShortDate(item.createdAt)}
                </AppText>
              </View>
              <Pressable accessibilityLabel="Fermer mail" accessibilityRole="button" onPress={onClose} style={styles.mailModalCloseButton}>
                <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.7} />
              </Pressable>
            </View>

            <View style={[styles.mailSummaryBox, { padding: scale.s(8) }]}>
              <AppText style={[styles.mailSummaryText, { fontSize: scale.fs(9), lineHeight: scale.fs(12) }]}>{item.summary}</AppText>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.mailBodyScroll}>
              <AppText style={[styles.mailBodyText, { fontSize: scale.fs(10), lineHeight: scale.fs(14) }]}>{item.body}</AppText>
            </ScrollView>

            <View style={[styles.mailActionRow, { gap: scale.s(7) }]}>
              {choices.map((choice, index) => {
                const primary = index === 0;
                return (
                  <Pressable
                    accessibilityLabel={choice.label}
                    accessibilityRole="button"
                    disabled={responding}
                    key={`${choice.action}-${choice.label}-${index}`}
                    onPress={() => {
                      if (!item) return;
                      if (choice.navigate && onNavigate) {
                        onNavigate(item);
                      } else {
                        onRespond(item.id, choice.action);
                      }
                    }}
                    style={({ pressed }) => [
                      primary ? styles.mailPrimaryAction : styles.mailSecondaryAction,
                      { minHeight: scale.s(32) },
                      responding && styles.disabledAction,
                      pressed && styles.pressedSoft,
                    ]}>
                    {primary ? (
                      <Send color="#061421" size={scale.s(13)} strokeWidth={3} />
                    ) : (
                      <CheckCircle2 color="#EAF3FF" size={scale.s(13)} strokeWidth={2.7} />
                    )}
                    <AppText
                      style={[
                        primary ? styles.mailPrimaryActionText : styles.mailSecondaryActionText,
                        { fontSize: scale.fs(9), lineHeight: scale.fs(11) },
                      ]}>
                      {choice.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function buildModuleContent(kind: ManagerModuleKind, data: ModuleData) {
  switch (kind) {
    case 'achievements':
      return buildAchievementsContent(data);
    case 'contracts':
      return buildContractsContent(data);
    case 'finance':
      return buildFinanceContent(data);
    case 'mail':
      return buildMailContent(data);
    case 'statistics':
      return buildStatisticsContent(data);
    case 'transfers':
      return buildTransfersContent(data);
    case 'trophies':
      return buildTrophiesContent(data);
  }
}

function buildMailContent(data: ModuleData) {
  const nextMatch = data.season?.nextMatch;
  const opponent = nextMatch ? getOpponentName(nextMatch, data.club?.id) : 'Aucun match';
  const inbox = data.inbox ?? emptyManagerInbox;
  const allItems = inbox.items.slice(0, 20);

  // Count items by category group
  const playerCategories: ManagerInboxCategory[] = ['PLAYER_MORALE', 'PLAYER_STARTING', 'PLAYER_RAISE', 'DISCIPLINE', 'TEAM_MORALE'];
  const contractCategories: ManagerInboxCategory[] = ['CONTRACT'];
  const presseCategories: ManagerInboxCategory[] = ['PRESS'];
  const socialCategories: ManagerInboxCategory[] = ['SOCIAL', 'FRIENDLY'];
  const ligueCategories: ManagerInboxCategory[] = ['NEWS'];

  const playerItems = allItems.filter((i) => playerCategories.includes(i.category));
  const contractItems = allItems.filter((i) => contractCategories.includes(i.category));
  const presseItems = allItems.filter((i) => presseCategories.includes(i.category));
  const socialItems = allItems.filter((i) => socialCategories.includes(i.category));
  const ligueItems = allItems.filter((i) => ligueCategories.includes(i.category));

  const sections: DetailSection[] = [];

  if (playerItems.length > 0) {
    sections.push({
      rows: formatInboxRows(playerItems),
      title: `Joueurs (${playerItems.length})`,
    });
  }
  if (contractItems.length > 0) {
    sections.push({
      rows: formatInboxRows(contractItems),
      title: `Contrats (${contractItems.length})`,
    });
  }
  if (presseItems.length > 0) {
    sections.push({
      rows: formatInboxRows(presseItems),
      title: `Presse (${presseItems.length})`,
    });
  }
  if (socialItems.length > 0) {
    sections.push({
      rows: formatInboxRows(socialItems),
      title: `Social (${socialItems.length})`,
    });
  }
  if (ligueItems.length > 0) {
    sections.push({
      rows: formatInboxRows(ligueItems),
      title: `Ligue (${ligueItems.length})`,
    });
  }

  if (sections.length === 0) {
    sections.push({
      rows: [{ detail: 'Aucune notification critique pour le moment', label: 'Boîte calme', value: '0' }],
      title: 'Boîte de réception',
    });
  }

  return {
    clubName: data.club?.name ?? 'Mon club',
    metrics: [
      { detail: 'à traiter', label: 'Non lus', value: String(inbox.unreadCount) },
      { detail: 'messages urgents', label: 'Urgent', tone: inbox.urgentCount > 0 ? '#FFB870' : '#99E600', value: String(inbox.urgentCount) },
      { detail: nextMatch ? `Journée ${nextMatch.matchday}` : 'calendrier', label: 'Prochain match', value: opponent },
      { detail: 'joueurs', label: 'Joueurs', value: String(playerItems.length) },
      { detail: 'contrats', label: 'Contrats', value: String(contractItems.length) },
    ],
    sections,
  };
}

function buildFinanceContent(data: ModuleData) {
  const finance = data.finance;
  const economy = data.club?.economySummary;
  const accounting = finance?.accounting;
  const budgetMinor = accounting?.budgetMinor ?? economy?.budgetMinor ?? data.club?.budgetMinor ?? 0;
  const projectedRevenueMinor = accounting?.projectedRevenueMinor ?? economy?.monthlyIncomeMinor ?? 0;
  const projectedExpensesMinor = accounting?.projectedExpenseBeforeSalaryMinor ?? economy?.maintenanceMinor ?? 0;
  const seasonSalaryDueMinor = accounting?.seasonSalaryDueMinor ?? economy?.monthlySalaryBill ?? 0;
  const projectedNetMinor = accounting?.projectedNetBeforeSalaryMinor ?? economy?.netBalanceMinor ?? 0;
  const activeSponsor = finance?.sponsors.current?.name ?? finance?.sponsors.availableOffers[0]?.name ?? 'Aucun sponsor actif';

  return {
    clubName: data.club?.name ?? finance?.club.name ?? 'Mon club',
    metrics: [
      { detail: 'solde disponible', label: 'Budget club', value: formatCompactMoney(budgetMinor) },
      { detail: 'avant salaires saison', label: 'Résultat prévu', tone: projectedNetMinor >= 0 ? '#99E600' : '#FF7F7F', value: formatSignedMoney(projectedNetMinor) },
      { detail: 'charges installations', label: 'Maintenance', value: formatCompactMoney(accounting?.maintenanceMinor ?? economy?.maintenanceMinor ?? 0) },
    ],
    sections: [
      {
        rows: [
          { label: 'Budget club', value: formatCompactMoney(budgetMinor) },
          { label: 'Revenus projetés', value: formatCompactMoney(projectedRevenueMinor) },
          { label: 'Dépenses projetées', value: formatCompactMoney(projectedExpensesMinor) },
          { label: 'Masse salariale', value: formatCompactMoney(seasonSalaryDueMinor) },
        ],
        title: 'Trésorerie',
      },
      {
        rows: [
          { detail: 'prix championnat', label: 'Championnat', value: formatTicket(finance?.ticketSettings.championshipTicketPriceMinor ?? economy?.stadiumTicketPriceMinor ?? 0) },
          { detail: finance?.activeCupTicket.label ?? 'Coupe active', label: 'Billet coupe', value: formatTicket(finance?.activeCupTicket.priceMinor ?? 0) },
          { detail: 'revenu stade prévu', label: 'Recette stade', value: formatCompactMoney(accounting?.projectedStadiumIncomeMinor ?? economy?.stadiumIncomeMinor ?? 0) },
        ],
        title: 'Billetterie',
      },
      {
        rows: [
          { detail: finance?.sponsors.current ? 'contrat actif' : 'meilleure offre disponible', label: 'Sponsor', value: activeSponsor },
          { detail: 'bonus signature', label: 'Prime sponsor', value: formatCompactMoney(finance?.sponsors.availableOffers[0]?.signingBonusMinor ?? 0) },
          { detail: 'revenu saison', label: 'Revenu sponsor', value: formatCompactMoney(accounting?.projectedSponsorIncomeMinor ?? economy?.sponsorIncomeMinor ?? 0) },
        ],
        title: 'Sponsors',
      },
      {
        rows:
          finance?.recentTransactions.length
            ? finance.recentTransactions.slice(0, 3).map((transaction) => ({
                detail: formatShortDate(transaction.createdAt),
                label: transaction.label,
                tone: transaction.amountMinor >= 0 ? '#99E600' : '#FF7F7F',
                value: formatSignedMoney(transaction.amountMinor),
              }))
            : [{ detail: 'aucune écriture récente', label: 'Journal', value: 'Vide' }],
        title: 'Transactions récentes',
      },
    ],
  };
}

function buildTransfersContent(data: ModuleData) {
  const market = data.transferMarket;
  const budgetMinor = market?.summary.safeTransferBudgetMinor ?? data.finance?.accounting.budgetMinor ?? data.club?.economySummary?.budgetMinor ?? data.club?.budgetMinor ?? 0;
  const prospects = market?.players.slice(0, 4) ?? [...(data.squad?.players ?? [])].sort((a, b) => b.potential - a.potential).slice(0, 4);

  return {
    clubName: market?.club.name ?? data.club?.name ?? 'Mon club',
    metrics: [
      { detail: 'enveloppe actuelle', label: 'Budget recrutement', value: formatCompactMoney(budgetMinor) },
      { detail: 'à garder bas', label: 'Pression transfert', value: `${market?.summary.transferPressure ?? data.club?.economySummary?.transferPressure ?? 0}%` },
      { detail: 'suivi interne', label: 'Joueurs observés', value: String(prospects.length) },
    ],
    sections: [
      {
        rows: [
          { detail: 'budget prudent conseillé', label: 'Enveloppe sûre', value: formatCompactMoney(Math.round(budgetMinor * 0.35)) },
          { detail: 'éviter de bloquer la trésorerie', label: 'Réserve club', value: formatCompactMoney(Math.round(budgetMinor * 0.2)) },
          { detail: 'selon niveau du joueur', label: 'Jetons approche', value: '1 à 5' },
        ],
        title: 'Budget recrutement',
      },
      {
        rows: [
          { detail: 'vitesse, dribble, centre', label: 'Ailiers rapides', value: 'Priorité 1' },
          { detail: 'rotation et duels', label: 'Défense centrale', value: 'Priorité 2' },
          { detail: 'remplacer fatigue ou blessure', label: 'Buteur de rotation', value: 'Priorité 3' },
        ],
        title: 'Postes prioritaires',
      },
      {
        rows: prospects.length
          ? prospects.map((player) => ({
              detail: `${formatPosition(player.position)} - ${player.age} ans`,
              label: player.displayName,
              value: `GEN ${player.overall} / POT ${player.potential}`,
            }))
          : [{ detail: 'aucun joueur suivi', label: 'Liste courte', value: 'Vide' }],
        title: 'Suivi joueurs',
      },
      {
        rows: [
          { detail: 'jeune joueur ou rotation', label: 'Négociation simple', value: '1 jeton' },
          { detail: 'titulaire confirmé', label: 'Négociation forte', value: '3 jetons' },
          { detail: 'top joueur, forte concurrence', label: 'Négociation premium', value: '5 jetons' },
        ],
        title: 'Règles de négociation',
      },
    ],
  };
}

function buildFallbackTransferMarketOffice(
  club: Club | null,
  finance: FinanceOffice | null,
  squad: MySquad | null,
): TransferMarketOffice {
  const guidance = finance?.guidance ?? buildFallbackFinanceGuidance(finance, club, null);
  const now = new Date();
  const nextWindowOpensAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const nextWindowClosesAt = new Date(nextWindowOpensAt.getTime() + 3 * 24 * 60 * 60 * 1000);
  const positions = Array.from(new Set((squad?.players ?? []).map((player) => player.position))).slice(0, 8) as TransferPlayerPosition[];

  return {
    club: {
      id: club?.id ?? 'club',
      name: club?.name ?? 'Mon club',
    },
    filters: {
      age: {
        max: 37,
        min: 16,
      },
      overall: {
        max: 80,
        min: 45,
      },
      positions,
      potential: {
        max: 85,
        min: 50,
      },
      priceMinor: {
        max: guidance.transferPlan.safeTransferBudgetMinor,
        min: 0,
      },
      sources: ['ALL', 'FREE_AGENT', 'LISTED_BY_CLUB'],
    },
    players: [],
    summary: {
      availablePlayers: 0,
      averageTargetPlayerValueMinor: guidance.transferPlan.averageTargetPlayerValueMinor,
      freeAgents: 0,
      listedByClub: 0,
      maxSuggestedSignings: guidance.transferPlan.maxSuggestedSignings,
      retiredFiltered: 0,
      safeTransferBudgetMinor: guidance.transferPlan.safeTransferBudgetMinor,
      transferPressure: club?.economySummary?.transferPressure ?? 0,
    },
    window: {
      arrivalLabel: 'Arrivée au prochain mercato',
      arrivalMode: 'NEXT_WINDOW',
      closesAt: null,
      code: 'CLOSED',
      currentWindowLabel: null,
      daysRemaining: null,
      isOpen: false,
      negotiationsAllowed: true,
      nextWindowClosesAt: nextWindowClosesAt.toISOString(),
      nextWindowLabel: 'Mercato hivernal',
      nextWindowOpensAt: nextWindowOpensAt.toISOString(),
    },
  };
}

function buildContractsContent(data: ModuleData) {
  const players = data.squad?.players ?? [];
  const expiringPlayers = [...players]
    .filter((player) => player.contract)
    .sort((a, b) => new Date(a.contract!.expiresAt).getTime() - new Date(b.contract!.expiresAt).getTime())
    .slice(0, 4);
  const salaryTotal = data.finance?.accounting.seasonSalaryDueMinor ?? players.reduce((total, player) => total + (player.contract?.salaryMinor ?? 0), 0);
  const highestSalary = [...players].sort((a, b) => (b.contract?.salaryMinor ?? 0) - (a.contract?.salaryMinor ?? 0))[0];

  return {
    clubName: data.club?.name ?? 'Mon club',
    metrics: [
      { detail: 'saison en cours', label: 'Masse salariale', value: formatCompactMoney(salaryTotal) },
      { detail: 'à traiter', label: 'Contrats courts', value: String(expiringPlayers.length) },
      { detail: 'prime victoire', label: 'Bonus match', value: formatCompactMoney(data.finance?.matchBonuses.winBonusMinor ?? 0) },
    ],
    sections: [
      {
        rows: expiringPlayers.length
          ? expiringPlayers.map((player) => ({
              detail: `${formatPosition(player.position)} - fin ${formatShortDate(player.contract!.expiresAt)}`,
              label: player.displayName,
              value: formatCompactMoney(player.contract!.salaryMinor),
            }))
          : [{ detail: 'aucune urgence détectée', label: 'Renouvellement', value: 'Stable' }],
        title: 'Contrats à renouveler',
      },
      {
        rows: [
          { detail: 'charge totale joueurs', label: 'Masse salariale', value: formatCompactMoney(salaryTotal) },
          { detail: highestSalary ? highestSalary.displayName : 'aucun joueur', label: 'Plus gros salaire', value: formatCompactMoney(highestSalary?.contract?.salaryMinor ?? 0) },
          { detail: 'budget actuel', label: 'Budget restant', value: formatCompactMoney(data.finance?.accounting.budgetMinor ?? data.club?.budgetMinor ?? 0) },
        ],
        title: 'Masse salariale',
      },
      {
        rows: [
          { detail: 'en cas de victoire', label: 'Prime victoire', value: formatCompactMoney(data.finance?.matchBonuses.winBonusMinor ?? 0) },
          { detail: 'en cas de nul', label: 'Prime nul', value: formatCompactMoney(data.finance?.matchBonuses.drawBonusMinor ?? 0) },
          { detail: highestSalary ? highestSalary.displayName : 'aucun joueur', label: 'Clause la plus haute', value: formatCompactMoney(highestSalary?.contract?.releaseClauseMinor ?? 0) },
        ],
        title: 'Clauses et primes',
      },
      {
        rows: players.slice(0, 3).map((player) => ({
          detail: `moral ${player.morale}% - fatigue ${player.fatigue}%`,
          label: player.displayName,
          value: player.status === 'AVAILABLE' ? 'Prêt' : player.status,
        })),
        title: 'État négociation',
      },
    ],
  };
}

function buildTrophiesContent(data: ModuleData) {
  const trophies = data.trophies ?? buildFallbackTrophyOffice(data.club);

  return {
    clubName: trophies.club.name,
    metrics: [
      { detail: 'palmarès complet', label: 'Titres', value: String(trophies.totals.all) },
      { detail: 'championnats gagnés', label: 'Championnats', value: String(trophies.totals.championships) },
      { detail: 'coupes gagnées', label: 'Coupes', value: String(trophies.totals.cups) },
    ],
    sections: [],
  };
}

function buildFallbackTrophyOffice(club: Club | null): TrophyOffice {
  return {
    club: {
      id: club?.id ?? 'club',
      name: club?.name ?? 'Mon club',
      wilayaName: club?.wilaya ?? null,
    },
    recent: [],
    totals: {
      all: 0,
      championships: 0,
      cups: 0,
    },
    trophies: filterTrophyItemsForClubZone(fallbackTrophyCatalog, { wilayaName: club?.wilaya ?? null }),
  };
}

function filterTrophyItemsForClubZone(
  items: TrophyItem[],
  context: { regionName?: string | null; sector?: string | null; wilayaName?: string | null },
) {
  const visibleSectorCupType = toSectorCupTrophyType(resolveClubTrophyCupZone(context));
  const sectorCupTypes = new Set(['CUP_CENTRE', 'CUP_EAST', 'CUP_NORTH', 'CUP_SOUTH', 'CUP_WEST']);

  return items.filter((item) => !sectorCupTypes.has(item.type) || item.type === visibleSectorCupType);
}

function resolveClubTrophyCupZone(context: {
  regionName?: string | null;
  sector?: string | null;
  wilayaName?: string | null;
}) {
  const wilayaName = context.wilayaName ? normalizeTrophyGeographicName(context.wilayaName) : null;
  if (wilayaName) {
    if (['alger', 'blida', 'boumerdes', 'tipaza', 'medea', 'bouira', 'tiziouzou', 'bejaia', 'chlef', 'aindefla'].includes(wilayaName)) {
      return 'CENTRE';
    }
    if (['setif', 'constantine', 'annaba', 'batna', 'jijel', 'skikda', 'guelma', 'soukahras', 'oumelbouaghi', 'khenchela', 'tebessa', 'mila', 'bordjbouarreridj', 'msila', 'biskra', 'eltarf'].includes(wilayaName)) {
      return 'EST';
    }
    if (['oran', 'tlemcen', 'sidibelabbes', 'mostaganem', 'mascara', 'relizane', 'aintemouchent', 'saida', 'tiaret', 'tissemsilt'].includes(wilayaName)) {
      return 'OUEST';
    }
    if (['adrar', 'bechar', 'beniabbes', 'bordjbadjimokhtar', 'djanet', 'djelfa', 'elbayadh', 'elmeniaa', 'elmghair', 'eloued', 'ghardaia', 'illizi', 'inguezzam', 'insalah', 'laghouat', 'naama', 'ouargla', 'ouleddjellal', 'tamanrasset', 'timimoun', 'tindouf', 'touggourt'].includes(wilayaName)) {
      return 'SUD';
    }
  }

  if (context.sector === 'EST' || context.sector === 'OUEST' || context.sector === 'SUD') {
    return context.sector;
  }

  const regionName = context.regionName ? normalizeTrophyGeographicName(context.regionName) : '';
  if (regionName.includes('ouest')) return 'OUEST';
  if (regionName.includes('sud')) return 'SUD';
  if (regionName.includes('est')) return 'EST';

  return 'CENTRE';
}

function toSectorCupTrophyType(zone: string) {
  if (zone === 'EST') return 'CUP_EAST';
  if (zone === 'OUEST') return 'CUP_WEST';
  if (zone === 'SUD') return 'CUP_SOUTH';
  return 'CUP_CENTRE';
}

function normalizeTrophyGeographicName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function buildAchievementCatalog(data: ModuleData): AchievementCategory[] {
  const standing = getCurrentStanding(data.season);
  const trophies = data.trophies ?? buildFallbackTrophyOffice(data.club);
  const players = data.squad?.players ?? [];
  const facilities = data.facilities?.facilities ?? [];
  const budgetMinor = data.finance?.accounting.budgetMinor ?? data.club?.economySummary?.budgetMinor ?? data.club?.budgetMinor ?? 0;
  const projectedNetMinor = data.finance?.accounting.projectedNetAfterSeasonSalaryMinor ?? data.club?.economySummary?.netBalanceMinor ?? 0;
  const ticketPriceMinor = data.finance?.ticketSettings.championshipTicketPriceMinor ?? data.club?.economySummary?.stadiumTicketPriceMinor ?? 0;
  const winBonusMinor = data.finance?.matchBonuses.winBonusMinor ?? 0;
  const sponsorSigned = Boolean(
    data.finance?.sponsors.current ||
      (data.club?.economySummary?.sponsorIncomeMinor ?? 0) > 0 ||
      data.club?.economySummary?.sponsorTier,
  );
  const played = standing?.played ?? 0;
  const wins = standing?.won ?? 0;
  const losses = standing?.lost ?? 0;
  const goalsFor = standing?.goalsFor ?? 0;
  const goalsAgainst = standing?.goalsAgainst ?? 0;
  const goalDifference = standing?.goalDifference ?? 0;
  const unbeatenStreak = countUnbeatenForm(data.season?.recentForm ?? []);
  const bestAttackGoals = Math.max(0, ...(data.season?.standings ?? []).map((item) => item.goalsFor));
  const averageOverall = players.length ? Math.round(players.reduce((sum, player) => sum + player.overall, 0) / players.length) : data.club?.teamOverall ?? 0;
  const averageMorale = players.length ? Math.round(players.reduce((sum, player) => sum + player.morale, 0) / players.length) : 0;
  const goldenProspects = players.filter((player) => player.potential >= 75 && player.age <= 23).length;
  const youngPlayers = players.filter((player) => player.age <= 21).length;
  const hotPlayers = players.filter((player) => (player.form ?? 0) >= 8).length;
  const lowMoralePlayers = players.filter((player) => player.morale < 35).length;
  const trophyConsecutiveProgress = estimateConsecutiveTrophyProgress(trophies);
  const wilayaChampionCount = getTrophyCount(trophies, 'CHAMPION_WILAYA');
  const localCupCount = getTrophyCount(trophies, 'CUP_WILAYA') +
    getTrophyCount(trophies, 'CUP_CENTRE') +
    getTrophyCount(trophies, 'CUP_EAST') +
    getTrophyCount(trophies, 'CUP_WEST') +
    getTrophyCount(trophies, 'CUP_SOUTH') +
    getTrophyCount(trophies, 'CUP_REGIONAL');
  const stadiumLevel = getFacilityLevel(facilities, 'STADIUM');
  const trainingLevel = getFacilityLevel(facilities, 'TRAINING_CENTER');
  const academyLevel = getFacilityLevel(facilities, 'ACADEMY');

  return [
    {
      icon: CalendarDays,
      id: 'matches',
      title: 'Matchs',
      items: [
        makeAchievement('first-win', 'Première victoire', 'Gagner un match officiel.', wins, 1),
        makeAchievement('five-wins', '5 victoires', 'Installer une vraie dynamique.', wins, 5),
        makeAchievement('ten-wins', '10 victoires', 'Transformer la saison en référence.', wins, 10),
        makeAchievement('unbeaten-three', 'Invaincu 3 matchs', 'Ne pas perdre sur trois sorties.', unbeatenStreak, 3),
        makeAchievement('unbeaten-five', 'Invaincu 5 matchs', 'Tenir une série sans défaite.', unbeatenStreak, 5),
        makeAchievement('top-three', 'Top 3', 'S’installer sur le podium.', standing && standing.position <= 3 ? 1 : 0, 1),
        makeAchievement('leader', 'Leader du championnat', 'Prendre la première place.', standing?.position === 1 ? 1 : 0, 1),
        makeAchievement('manager-ten-games', '10 matchs gérés', 'Atteindre dix matchs officiels.', played, 10),
      ],
    },
    {
      icon: Target,
      id: 'goals',
      title: 'Buts',
      items: [
        makeAchievement('first-goal', 'Premier but', 'Marquer le premier but de l’ère manager.', goalsFor, 1),
        makeAchievement('ten-goals', '10 buts', 'Atteindre dix buts en championnat.', goalsFor, 10),
        makeAchievement('twenty-five-goals', '25 buts', 'Construire une attaque dangereuse.', goalsFor, 25),
        makeAchievement('fifty-goals', '50 buts', 'Devenir une machine offensive.', goalsFor, 50),
        makeAchievement('positive-difference', 'Différence positive', 'Avoir plus de buts pour que contre.', goalDifference > 0 ? 1 : 0, 1),
        makeAchievement('best-attack', 'Meilleure attaque', 'Être l’équipe qui marque le plus.', goalsFor > 0 && goalsFor >= bestAttackGoals ? 1 : 0, 1),
        makeAchievement('solid-defense', 'Défense solide', 'Encaisser cinq buts ou moins après cinq matchs.', played >= 5 && goalsAgainst <= 5 ? 1 : Math.max(0, played), 5),
        makeAchievement('three-goal-average', 'Moyenne 3 buts', 'Atteindre trois buts par match.', played > 0 ? Math.round((goalsFor / played) * 10) : 0, 30, { progressLabel: played > 0 ? `${(goalsFor / played).toFixed(1).replace('.', ',')}/match` : '0/match' }),
      ],
    },
    {
      icon: Sparkles,
      id: 'set-pieces',
      title: 'Coups de pied arrêtés',
      items: [
        makeAchievement('first-penalty', 'Premier penalty', 'Marquer sur penalty.', 0, 1, { tracking: true }),
        makeAchievement('five-penalties', '5 penalties', 'Devenir fiable dans la surface.', 0, 5, { tracking: true }),
        makeAchievement('first-free-kick', 'Premier coup franc', 'Marquer le premier coup franc direct.', 0, 1, { tracking: true }),
        makeAchievement('ten-free-kicks', '10 coups francs', 'Construire une réputation de spécialiste.', 0, 10, { tracking: true }),
        makeAchievement('corner-assist', 'Premier corner décisif', 'Faire la différence sur corner.', 0, 1, { tracking: true }),
        makeAchievement('set-piece-master', 'Tireur spécialiste', 'Cumuler penalties et coups francs décisifs.', 0, 15, { tracking: true }),
      ],
    },
    {
      icon: Trophy,
      id: 'titles',
      title: 'Titres',
      items: [
        makeAchievement('first-title', 'Premier titre', 'Soulever le premier trophée du club.', trophies.totals.all, 1),
        makeAchievement('first-championship', 'Premier championnat', 'Gagner une division.', trophies.totals.championships, 1),
        makeAchievement('first-cup', 'Première coupe', 'Gagner une compétition à élimination.', trophies.totals.cups, 1),
        makeAchievement('three-consecutive-titles', '3 titres d’affilée', 'Enchaîner trois saisons avec trophée.', trophyConsecutiveProgress, 3),
        makeAchievement('season-double', 'Doublé saison', 'Gagner championnat et coupe sur la même saison.', 0, 2, { tracking: true }),
        makeAchievement('wilaya-champion', 'Champion Wilaya', 'Gagner le premier niveau local.', wilayaChampionCount, 1),
        makeAchievement('local-cup', 'Coupe locale', 'Remporter une coupe régionale ou de wilaya.', localCupCount, 1),
        makeAchievement('collector', 'Collectionneur', 'Accumuler cinq titres au palmarès.', trophies.totals.all, 5),
      ],
    },
    {
      icon: ShieldCheck,
      id: 'club',
      title: 'Club',
      items: [
        makeAchievement('club-founded', 'Fondation du club', 'Créer l’identité sportive.', data.club ? 1 : 0, 1),
        makeAchievement('full-identity', 'Identité complète', 'Nom, stade, ultras et wilaya renseignés.', data.club?.name && data.club?.stadiumName && data.club?.ultrasName && data.club?.wilaya ? 1 : 0, 1),
        makeAchievement('sponsor-signed', 'Sponsor signé', 'Sécuriser un partenaire financier.', sponsorSigned ? 1 : 0, 1),
        makeAchievement('healthy-budget', 'Gestion saine', 'Garder au moins 10 M DZD de budget.', budgetMinor, 10_000_000, { progressLabel: formatCompactMoney(budgetMinor) }),
        makeAchievement('solid-budget', 'Trésorerie solide', 'Garder au moins 25 M DZD.', budgetMinor, 25_000_000, { progressLabel: formatCompactMoney(budgetMinor) }),
        makeAchievement('positive-season', 'Saison positive', 'Prévoir un solde de saison positif.', projectedNetMinor > 0 ? 1 : 0, 1),
        makeAchievement('stadium-three', 'Stade niveau 3', 'Améliorer le stade au niveau 3.', stadiumLevel, 3),
        makeAchievement('stadium-five', 'Stade niveau 5', 'Construire une base de revenus solide.', stadiumLevel, 5),
        makeAchievement('training-two', 'Entraînement niveau 2', 'Améliorer le centre d’entraînement.', trainingLevel, 2),
        makeAchievement('academy-start', 'Académie lancée', 'Débloquer une vraie filière jeunes.', academyLevel, 1),
      ],
    },
    {
      icon: UsersRound,
      id: 'squad',
      title: 'Effectif',
      items: [
        makeAchievement('eleven-players', 'Onze de départ', 'Avoir au moins onze joueurs.', players.length, 11),
        makeAchievement('team-sixty', 'Équipe 60', 'Atteindre 60 de niveau moyen.', averageOverall, 60),
        makeAchievement('team-seventy', 'Équipe 70', 'Atteindre 70 de niveau moyen.', averageOverall, 70),
        makeAchievement('team-eighty', 'Équipe 80', 'Atteindre 80 de niveau moyen.', averageOverall, 80),
        makeAchievement('young-player', 'Jeune lancé', 'Intégrer un joueur de 21 ans ou moins.', youngPlayers, 1),
        makeAchievement('golden-generation', 'Génération dorée', 'Avoir trois jeunes à potentiel 75+.', goldenProspects, 3),
        makeAchievement('positive-morale', 'Moral positif', 'Atteindre 70 de moral moyen.', averageMorale, 70),
        makeAchievement('hot-player', 'Joueur en forme', 'Avoir un joueur avec forme 8+.', hotPlayers, 1),
        makeAchievement('stable-dressing-room', 'Vestiaire stable', 'Aucun joueur sous 35 de moral.', players.length > 0 && lowMoralePlayers === 0 ? 1 : 0, 1),
      ],
    },
    {
      icon: Medal,
      id: 'manager',
      title: 'Manager',
      items: [
        makeAchievement('first-season', 'Première saison', 'Démarrer une saison officielle.', data.season ? 1 : 0, 1),
        makeAchievement('ticket-policy', 'Billetterie définie', 'Fixer un tarif de championnat.', ticketPriceMinor > 0 ? 1 : 0, 1),
        makeAchievement('win-bonus-policy', 'Prime victoire réglée', 'Définir une prime de victoire.', winBonusMinor > 0 ? 1 : 0, 1),
        makeAchievement('promotion-zone', 'Zone de montée', 'Être dans une position de montée.', standing?.isPromotionZone ? 1 : 0, 1),
        makeAchievement('never-give-up', 'Invaincu cette saison', 'Ne pas avoir encore perdu.', played > 0 && losses === 0 ? 1 : 0, 1),
        makeAchievement('patient-builder', 'Bâtisseur patient', 'Atteindre quatre journées jouées.', played, 4),
      ],
    },
  ];
}

function makeAchievement(
  id: string,
  title: string,
  description: string,
  progress: number,
  target: number,
  options: { progressLabel?: string; tracking?: boolean } = {},
): AchievementItem {
  const normalizedProgress = Math.max(0, Math.round(progress));
  const normalizedTarget = Math.max(1, Math.round(target));
  const status: AchievementStatus = options.tracking
    ? 'TRACKING'
    : normalizedProgress >= normalizedTarget
      ? 'UNLOCKED'
      : normalizedProgress > 0
        ? 'IN_PROGRESS'
        : 'LOCKED';

  return {
    description,
    id,
    progress: normalizedProgress,
    progressLabel: options.progressLabel ?? (options.tracking ? 'Stat future' : `${Math.min(normalizedProgress, normalizedTarget)}/${normalizedTarget}`),
    status,
    target: normalizedTarget,
    title,
  };
}

function getAchievementStatusLabel(status: AchievementStatus) {
  if (status === 'UNLOCKED') return 'Débloquée';
  if (status === 'IN_PROGRESS') return 'En cours';
  if (status === 'TRACKING') return 'À suivre';
  return 'À faire';
}

function getAchievementStatusTone(status: AchievementStatus, accent: string) {
  if (status === 'UNLOCKED') return accent;
  if (status === 'IN_PROGRESS') return '#63D6FF';
  if (status === 'TRACKING') return '#EACB76';
  return '#AFC0D0';
}

function countUnbeatenForm(form: Array<'D' | 'N' | 'V'>) {
  let count = 0;
  for (const result of form) {
    if (result === 'D') break;
    count += 1;
  }
  return count;
}

function estimateConsecutiveTrophyProgress(trophies: TrophyOffice) {
  const recentSeasonNames = new Set(trophies.recent.map((item) => item.seasonName));
  return Math.min(3, Math.max(recentSeasonNames.size, trophies.totals.all > 0 ? 1 : 0));
}

function getTrophyCount(trophies: TrophyOffice, type: TrophyItem['type']) {
  return trophies.trophies.find((item) => item.type === type)?.count ?? 0;
}

function getFacilityLevel(facilities: FacilitiesOffice['facilities'], type: FacilitiesOffice['facilities'][number]['type']) {
  return facilities.find((facility) => facility.type === type)?.level ?? 0;
}

type SeasonMatch = MySeason['scheduledMatches'][number];
type MatchSide = 'away' | 'home';
type CompetitionSummary = {
  drawn: number;
  goalDifference: number;
  goalsAgainst: number;
  goalsFor: number;
  lost: number;
  played: number;
  points: number;
  won: number;
};
type DetailedMatchStats = {
  fouls: number;
  injuries: number;
  possessionAverage: number;
  redCards: number;
  shots: number;
  shotsOnTarget: number;
  statsMatchCount: number;
  xG: number;
  yellowCards: number;
};

function buildStatisticsDashboardData(data: ModuleData): {
  sections: DetailSection[];
  total: CompetitionSummary;
} {
  const standing = getCurrentStanding(data.season);
  const detailedMatches = getCurrentUserPlayedMatches(data.season, data.club);
  const championshipMatches = detailedMatches.filter((match) => match.competitionType === 'CHAMPIONSHIP');
  const cupMatches = detailedMatches.filter((match) => isCupCompetition(match.competitionType));
  const friendlyMatches = detailedMatches.filter((match) => match.competitionType === 'FRIENDLY');
  const championship = standing ? summaryFromStanding(standing) : summarizeMatches(championshipMatches, data.club);
  const cups = summarizeMatches(cupMatches, data.club);
  const friendlies = summarizeMatches(friendlyMatches, data.club);
  const total = combineCompetitionSummaries([championship, cups, friendlies]);
  const detailedStats = summarizeDetailedMatchStats(detailedMatches, data.club);
  const players = data.squad?.players ?? [];
  const averageOverall = players.length ? Math.round(players.reduce((sum, player) => sum + player.overall, 0) / players.length) : data.club?.teamOverall ?? 0;
  const budgetMinor = data.finance?.accounting.budgetMinor ?? data.club?.economySummary?.budgetMinor ?? data.club?.budgetMinor ?? 0;
  const manOfMatchCount = countManOfMatchEvents(detailedMatches, data.club);
  const manOfMatchValue = manOfMatchCount > 0 ? String(manOfMatchCount) : 'À brancher';
  const recentRows = detailedMatches
    .slice()
    .sort((left, right) => new Date(right.playedAt ?? right.scheduledAt ?? 0).getTime() - new Date(left.playedAt ?? left.scheduledAt ?? 0).getTime())
    .slice(0, 4)
    .map((match) => ({
      detail: `${formatCompetitionType(match.competitionType)} - ${formatShortDate(match.playedAt ?? match.scheduledAt ?? new Date())}`,
      label: formatMatchScoreline(match),
      tone: getResultTone(getMatchResult(match, data.club)),
      value: getMatchResult(match, data.club),
    }));

  return {
    total,
    sections: [
      {
        rows: [
          { detail: data.season?.division.name ?? 'division', label: 'Classement', value: standing ? formatOrdinal(standing.position) : '-' },
          { detail: 'toutes compétitions connues', label: 'Bilan', value: formatRecord(total) },
          { detail: 'championnat', label: 'Points', value: String(standing?.points ?? total.points) },
          { detail: 'buts pour / contre', label: 'Différence', value: formatSignedNumber(total.goalDifference) },
        ],
        title: 'Bilan général',
      },
      {
        rows: [
          { detail: formatCompetitionDetail(championship), label: 'Championnat', value: String(championship.played) },
          { detail: formatCompetitionDetail(cups), label: 'Coupes', value: String(cups.played) },
          { detail: formatCompetitionDetail(friendlies), label: 'Matchs amicaux', value: String(friendlies.played) },
        ],
        title: 'Par compétition',
      },
      {
        rows: [
          { detail: 'toutes compétitions', label: 'Buts marqués', value: String(total.goalsFor) },
          { detail: 'toutes compétitions', label: 'Buts encaissés', value: String(total.goalsAgainst) },
          { detail: 'moyenne par match', label: 'Buts / match', value: total.played > 0 ? formatDecimal(total.goalsFor / total.played) : '0' },
          { detail: 'matchs détaillés', label: 'Clean sheets', value: String(countCleanSheets(detailedMatches, data.club)) },
        ],
        title: 'Attaque / Défense',
      },
      {
        rows: [
          { detail: 'matchs avec stats détaillées', label: 'Cartons jaunes', value: String(detailedStats.yellowCards) },
          { detail: 'matchs avec stats détaillées', label: 'Cartons rouges', value: String(detailedStats.redCards) },
          { detail: 'fautes commises', label: 'Fautes', value: String(detailedStats.fouls) },
          { detail: 'blessures en match', label: 'Blessures', value: String(detailedStats.injuries) },
        ],
        title: 'Discipline',
      },
      {
        rows: [
          { detail: 'total matchs détaillés', label: 'Tirs', value: String(detailedStats.shots) },
          { detail: 'tirs cadrés', label: 'Cadrés', value: String(detailedStats.shotsOnTarget) },
          { detail: 'possession moyenne', label: 'Possession', value: `${detailedStats.possessionAverage}%` },
          { detail: 'expected goals cumulés', label: 'xG', value: formatDecimal(detailedStats.xG) },
        ],
        title: 'Performance match',
      },
      {
        rows: [
          { detail: 'stat à exposer depuis les news match', label: 'Homme du match', value: manOfMatchValue },
          { detail: 'joueurs disponibles', label: 'Effectif', value: String(players.length) },
          { detail: 'niveau moyen', label: 'GEN équipe', value: String(averageOverall) },
          { detail: 'budget actuel', label: 'Budget', value: formatCompactMoney(budgetMinor) },
        ],
        title: 'Distinctions et club',
      },
      {
        rows: recentRows.length > 0
          ? recentRows
          : [{ detail: 'aucun match terminé', label: 'Dernier match', value: '-' }],
        title: 'Derniers matchs',
      },
    ],
  };
}

function getCurrentUserPlayedMatches(season: MySeason | null, club: Club | null) {
  return (season?.scheduledMatches ?? []).filter((match) =>
    match.status === 'PLAYED' &&
    match.homeScore !== null &&
    match.awayScore !== null &&
    isCurrentUserScheduledMatch(match, club)
  );
}

function isCurrentUserScheduledMatch(match: SeasonMatch, club: Club | null) {
  return Boolean(
    match.isCurrentUserMatch ||
      (club?.id && (match.homeClubId === club.id || match.awayClubId === club.id)) ||
      (club?.name && (match.homeClubName === club.name || match.awayClubName === club.name)),
  );
}

function resolveCurrentUserSide(match: SeasonMatch, club: Club | null): MatchSide {
  if (club?.id && match.awayClubId === club.id) return 'away';
  if (club?.id && match.homeClubId === club.id) return 'home';
  if (club?.name && match.awayClubName === club.name) return 'away';
  return 'home';
}

function isCupCompetition(type: SeasonMatch['competitionType']) {
  return type === 'ALGERIA_CUP' || type === 'REGIONAL_CUP' || type === 'SECTOR_CUP' || type === 'WILAYA_CUP';
}

function summaryFromStanding(standing: NonNullable<ReturnType<typeof getCurrentStanding>>): CompetitionSummary {
  return {
    drawn: standing.drawn,
    goalDifference: standing.goalDifference,
    goalsAgainst: standing.goalsAgainst,
    goalsFor: standing.goalsFor,
    lost: standing.lost,
    played: standing.played,
    points: standing.points,
    won: standing.won,
  };
}

function summarizeMatches(matches: SeasonMatch[], club: Club | null): CompetitionSummary {
  return matches.reduce<CompetitionSummary>((summary, match) => {
    const side = resolveCurrentUserSide(match, club);
    const goalsFor = side === 'home' ? match.homeScore ?? 0 : match.awayScore ?? 0;
    const goalsAgainst = side === 'home' ? match.awayScore ?? 0 : match.homeScore ?? 0;
    const won = goalsFor > goalsAgainst ? 1 : 0;
    const drawn = goalsFor === goalsAgainst ? 1 : 0;
    const lost = goalsFor < goalsAgainst ? 1 : 0;

    return {
      drawn: summary.drawn + drawn,
      goalDifference: summary.goalDifference + goalsFor - goalsAgainst,
      goalsAgainst: summary.goalsAgainst + goalsAgainst,
      goalsFor: summary.goalsFor + goalsFor,
      lost: summary.lost + lost,
      played: summary.played + 1,
      points: summary.points + (won ? 3 : drawn ? 1 : 0),
      won: summary.won + won,
    };
  }, emptyCompetitionSummary());
}

function combineCompetitionSummaries(summaries: CompetitionSummary[]) {
  return summaries.reduce<CompetitionSummary>((total, summary) => ({
    drawn: total.drawn + summary.drawn,
    goalDifference: total.goalDifference + summary.goalDifference,
    goalsAgainst: total.goalsAgainst + summary.goalsAgainst,
    goalsFor: total.goalsFor + summary.goalsFor,
    lost: total.lost + summary.lost,
    played: total.played + summary.played,
    points: total.points + summary.points,
    won: total.won + summary.won,
  }), emptyCompetitionSummary());
}

function emptyCompetitionSummary(): CompetitionSummary {
  return {
    drawn: 0,
    goalDifference: 0,
    goalsAgainst: 0,
    goalsFor: 0,
    lost: 0,
    played: 0,
    points: 0,
    won: 0,
  };
}

function summarizeDetailedMatchStats(matches: SeasonMatch[], club: Club | null): DetailedMatchStats {
  const stats = matches.reduce(
    (summary, match) => {
      const side = resolveCurrentUserSide(match, club);
      const teamStats = match.stats?.[side];
      if (!teamStats) {
        return summary;
      }

      return {
        fouls: summary.fouls + teamStats.fouls,
        injuries: summary.injuries + teamStats.injuries,
        possession: summary.possession + teamStats.possession,
        redCards: summary.redCards + teamStats.redCards,
        shots: summary.shots + teamStats.shots,
        shotsOnTarget: summary.shotsOnTarget + teamStats.shotsOnTarget,
        statsMatchCount: summary.statsMatchCount + 1,
        xG: summary.xG + teamStats.xG,
        yellowCards: summary.yellowCards + teamStats.yellowCards,
      };
    },
    {
      fouls: 0,
      injuries: 0,
      possession: 0,
      redCards: 0,
      shots: 0,
      shotsOnTarget: 0,
      statsMatchCount: 0,
      xG: 0,
      yellowCards: 0,
    },
  );

  return {
    ...stats,
    possessionAverage: stats.statsMatchCount > 0 ? Math.round(stats.possession / stats.statsMatchCount) : 0,
  };
}

function countCleanSheets(matches: SeasonMatch[], club: Club | null) {
  return matches.filter((match) => {
    const side = resolveCurrentUserSide(match, club);
    const goalsAgainst = side === 'home' ? match.awayScore ?? 0 : match.homeScore ?? 0;
    return goalsAgainst === 0;
  }).length;
}

function countManOfMatchEvents(matches: SeasonMatch[], club: Club | null) {
  return matches.reduce((count, match) => {
    const clubId = club?.id ?? null;
    return count + match.summaryEvents.filter((event) =>
      event.type === 'PLAYER_MOTM' &&
      (!clubId || event.clubId === clubId)
    ).length;
  }, 0);
}

function getMatchResult(match: SeasonMatch, club: Club | null) {
  const side = resolveCurrentUserSide(match, club);
  const goalsFor = side === 'home' ? match.homeScore ?? 0 : match.awayScore ?? 0;
  const goalsAgainst = side === 'home' ? match.awayScore ?? 0 : match.homeScore ?? 0;
  if (goalsFor > goalsAgainst) return 'V';
  if (goalsFor < goalsAgainst) return 'D';
  return 'N';
}

function getResultTone(result: string) {
  if (result === 'V') return '#99E600';
  if (result === 'D') return '#FF9F6E';
  return '#63D6FF';
}

function formatRecord(summary: CompetitionSummary) {
  return `${summary.won}-${summary.drawn}-${summary.lost}`;
}

function formatCompetitionDetail(summary: CompetitionSummary) {
  const matchLabel = summary.played > 1 ? 'matchs' : 'match';
  return `${summary.played} ${matchLabel} - ${summary.won}V ${summary.drawn}N ${summary.lost}D`;
}

function formatCompetitionType(type: SeasonMatch['competitionType']) {
  const labels: Record<SeasonMatch['competitionType'], string> = {
    ALGERIA_CUP: "Coupe d'Algérie",
    CHAMPIONSHIP: 'Championnat',
    FRIENDLY: 'Amical',
    REGIONAL_CUP: 'Coupe régionale',
    SECTOR_CUP: 'Coupe secteur',
    WILAYA_CUP: 'Coupe wilaya',
  };

  return labels[type];
}

function formatMatchScoreline(match: SeasonMatch) {
  return `${match.homeClubName} ${match.homeScore ?? '-'}-${match.awayScore ?? '-'} ${match.awayClubName}`;
}

function formatDecimal(value: number) {
  return value.toFixed(1).replace(/\.0$/, '').replace('.', ',');
}

function buildAchievementsContent(data: ModuleData) {
  const standing = getCurrentStanding(data.season);
  const stadium = data.facilities?.facilities.find((facility) => facility.type === 'STADIUM');
  const budgetMinor = data.club?.economySummary?.budgetMinor ?? data.club?.budgetMinor ?? data.facilities?.budgetMinor ?? 0;
  const progress = Math.min(100, 20 + (standing?.won ?? 0) * 10 + (stadium?.level ?? 0) * 3);

  return {
    clubName: data.club?.name ?? 'Mon club',
    metrics: [
      { detail: 'réalisations estimées', label: 'Progression', value: `${progress}%` },
      { detail: 'victoires championnat', label: 'Matchs gagnés', value: String(standing?.won ?? 0) },
      { detail: 'niveau stade', label: 'Installations', value: stadium ? `${stadium.level}/${stadium.maxLevel}` : '-' },
    ],
    sections: [
      {
        rows: [
          { detail: data.club?.foundedAt ? formatShortDate(data.club.foundedAt) : 'club créé', label: 'Fondation du club', value: data.club ? 'Validé' : 'A faire' },
          { detail: data.club?.stadiumName ?? 'stade', label: 'Identité complète', value: data.club?.ultrasName ? 'Validé' : 'A finir' },
          { detail: 'suivi global manager', label: 'Progression', value: `${progress}%` },
        ],
        title: 'Réalisations club',
      },
      {
        rows: [
          { detail: 'gagner en championnat', label: 'Première victoire', value: (standing?.won ?? 0) > 0 ? 'Validé' : 'A faire' },
          { detail: 'enchaîner 3 bons résultats', label: 'Série positive', value: data.season?.recentForm.includes('V') ? 'En cours' : 'A faire' },
          { detail: 'rester en zone haute', label: 'Top 3', value: standing && standing.position <= 3 ? 'Validé' : 'A faire' },
        ],
        title: 'Défis saison',
      },
      {
        rows: [
          { detail: stadium?.nextEffectLabel ?? 'niveau suivant', label: 'Stade', value: stadium ? `Niv. ${stadium.level}` : '-' },
          { detail: 'boosts en attente', label: 'Boosts générés', value: String(data.facilities?.boostBalances.reduce((sum, boost) => sum + boost.pending, 0) ?? 0) },
          { detail: 'budget amélioration', label: 'Budget club', value: formatCompactMoney(budgetMinor) },
        ],
        title: 'Installations',
      },
      {
        rows: [
          { detail: 'atteindre 10 M DZD', label: 'Gestion saine', value: budgetMinor >= 10_000_000 ? 'Validé' : 'En cours' },
          { detail: 'débloquer les paliers club', label: 'Récompenses', value: 'A suivre' },
          { detail: 'progression manager', label: 'Niveau carrière', value: 'Débutant' },
        ],
        title: 'Récompenses',
      },
    ],
  };
}

function buildStatisticsContent(data: ModuleData) {
  const standing = getCurrentStanding(data.season);
  const players = data.squad?.players ?? [];
  const averageOverall = players.length ? Math.round(players.reduce((sum, player) => sum + player.overall, 0) / players.length) : data.club?.teamOverall ?? 0;
  const budgetMinor = data.finance?.accounting.budgetMinor ?? data.club?.economySummary?.budgetMinor ?? data.club?.budgetMinor ?? 0;

  return {
    clubName: data.club?.name ?? 'Mon club',
    metrics: [
      { detail: data.season?.division.name ?? 'division', label: 'Classement', value: standing ? formatOrdinal(standing.position) : '-' },
      { detail: 'moyenne effectif', label: 'GEN équipe', value: String(averageOverall) },
      { detail: 'trésorerie', label: 'Budget', value: formatCompactMoney(budgetMinor) },
    ],
    sections: [
      {
        rows: [
          { detail: 'rang championnat', label: 'Classement', value: standing ? formatOrdinal(standing.position) : '-' },
          { detail: 'points obtenus', label: 'Points', value: String(standing?.points ?? 0) },
          { detail: 'buts pour / contre', label: 'Différence', value: formatSignedNumber(standing?.goalDifference ?? 0) },
        ],
        title: 'Tableau statistiques',
      },
      {
        rows: [
          { detail: 'buts marqués', label: 'Attaque', value: String(standing?.goalsFor ?? 0) },
          { detail: 'buts encaissés', label: 'Défense', value: String(standing?.goalsAgainst ?? 0) },
          { detail: 'forme récente', label: 'Forme', value: data.season?.recentForm.join(' ') || '-' },
        ],
        title: 'Performance sportive',
      },
      {
        rows: [
          { detail: 'joueurs disponibles', label: 'Effectif', value: String(players.length) },
          { detail: 'niveau moyen', label: 'GEN moyenne', value: String(averageOverall) },
          { detail: 'meilleur potentiel', label: 'Potentiel max', value: String(Math.max(0, ...players.map((player) => player.potential))) },
        ],
        title: 'Effectif',
      },
      {
        rows: [
          { detail: 'budget actuel', label: 'Finance', value: formatCompactMoney(budgetMinor) },
          { detail: 'maintenance club', label: 'Charges', value: formatCompactMoney(data.finance?.accounting.maintenanceMinor ?? data.club?.economySummary?.maintenanceMinor ?? 0) },
          { detail: 'stade et centres', label: 'Installations', value: `${data.facilities?.facilities.length ?? 0}` },
        ],
        title: 'Finance et installations',
      },
    ],
  };
}

function formatInboxRows(items: ManagerInboxItem[]): DetailRow[] {
  return items.map((item) => ({
    detail: `${formatInboxCategory(item.category)} - ${item.source} - ${formatShortDate(item.createdAt)}`,
    label: item.title,
    mail: item,
    tone: getInboxPriorityTone(item.priority),
    value: formatInboxPriority(item.priority),
  }));
}

function formatInboxCategory(category: ManagerInboxCategory) {
  const labels: Record<ManagerInboxCategory, string> = {
    CONTRACT: 'Contrat',
    DISCIPLINE: 'Discipline',
    FRIENDLY: 'Amical',
    NEWS: 'Ligue',
    PLAYER_MORALE: 'Vestiaire',
    PLAYER_RAISE: 'Salaire',
    PLAYER_STARTING: 'Temps de jeu',
    PRESS: 'Presse',
    SOCIAL: 'Manager',
    TEAM_MORALE: 'Moral équipe',
  };

  return labels[category];
}

function formatInboxPriority(priority: ManagerInboxItem['priority']) {
  if (priority === 'HIGH') return 'Urgent';
  if (priority === 'MEDIUM') return 'A traiter';
  return 'Info';
}

function getInboxPriorityTone(priority: ManagerInboxItem['priority']) {
  if (priority === 'HIGH') return '#FFB870';
  if (priority === 'MEDIUM') return '#63D6FF';
  return '#99E600';
}

type InboxResponseChoice = {
  action: ManagerInboxResponseAction;
  label: string;
  navigate?: boolean;
};

function getInboxResponseChoices(item: ManagerInboxItem): InboxResponseChoice[] {
  const category = item.category;

  switch (category) {
    case 'PLAYER_STARTING':
      return [
        { action: 'PROMISE_STARTING', label: 'Promis!' },
        { action: 'DELAY_STARTING', label: 'Plus tard' },
        { action: 'DEMAND_TRAINING', label: 'Travaille plus!' },
        { action: 'ENCOURAGE_PLAYER', label: 'Encourager' },
      ];
    case 'PLAYER_MORALE':
      return [
        { action: 'ENCOURAGE_PLAYER', label: 'Encourager' },
        { action: 'REASSURE_PLAYER', label: 'Rassurer' },
        { action: 'WARN_PLAYER', label: 'Avertir' },
        { action: 'ARCHIVE', label: 'Ignorer' },
      ];
    case 'PLAYER_RAISE':
      return [
        { action: 'ACCEPT_RAISE', label: 'Accepter' },
        { action: 'OPEN_NEGOTIATION', label: 'Ouvrir négo' },
        { action: 'REJECT_RAISE', label: 'Refuser' },
      ];
    case 'CONTRACT':
      if (isTransferNegotiationInboxItem(item)) {
        return [
          { action: 'ARCHIVE', label: 'Ouvrir négo', navigate: true },
          { action: 'ARCHIVE', label: 'Plus tard' },
        ];
      }
      return [
        { action: 'OPEN_NEGOTIATION', label: 'Renouveler' },
        { action: 'ARCHIVE', label: 'Plus tard' },
      ];
    case 'PRESS':
      return [{ action: 'ARCHIVE', label: 'Aller à la conférence', navigate: true }];
    case 'FRIENDLY':
    case 'SOCIAL':
      return [{ action: 'ARCHIVE', label: 'Voir' }];
    case 'NEWS':
      if (isFinanceInboxItem(item)) {
        return [{ action: 'ARCHIVE', label: 'Ouvrir finance', navigate: true }];
      }
      return [{ action: 'ARCHIVE', label: 'Classer' }];
    case 'DISCIPLINE':
      return [
        { action: 'WARN_PLAYER', label: 'Parler au joueur' },
        { action: 'ENCOURAGE_PLAYER', label: 'Encourager' },
        { action: 'ARCHIVE', label: 'Classer' },
      ];
    case 'TEAM_MORALE':
      return [
        { action: 'ENCOURAGE_PLAYER', label: 'Discours motivant' },
        { action: 'REASSURE_PLAYER', label: 'Rassurer le groupe' },
        { action: 'ARCHIVE', label: 'Classer' },
      ];
  }
}

function isFinanceInboxItem(item: ManagerInboxItem) {
  return item.source === 'Conseiller financier' || item.fingerprint.startsWith('finance:');
}

function isTransferNegotiationInboxItem(item: ManagerInboxItem) {
  const metadata = item.metadata;
  return item.source === 'Marché des transferts' ||
    item.fingerprint.startsWith('transfer-negotiation:') ||
    Boolean(metadata && typeof metadata === 'object' && 'source' in metadata && metadata.source === 'TRANSFER_NEGOTIATION');
}

function invalidateTransferNegotiationQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ['transfer-negotiations'] });
  void queryClient.invalidateQueries({ queryKey: ['transfer-market'] });
}

function needsFinance(kind: ManagerModuleKind) {
  return ['achievements', 'contracts', 'finance', 'statistics', 'transfers'].includes(kind);
}

function needsSquad(kind: ManagerModuleKind) {
  return ['achievements', 'contracts', 'statistics', 'transfers'].includes(kind);
}

function needsSeason(kind: ManagerModuleKind) {
  return ['achievements', 'contracts', 'mail', 'statistics', 'trophies'].includes(kind);
}

function needsFacilities(kind: ManagerModuleKind) {
  return ['achievements', 'finance', 'statistics'].includes(kind);
}

function needsTrophies(kind: ManagerModuleKind) {
  return ['achievements', 'trophies'].includes(kind);
}

function getCurrentStanding(season: MySeason | null) {
  return season?.standings.find((standing) => standing.isCurrentUserClub) ?? null;
}

function getOpponentName(match: NonNullable<MySeason['nextMatch']>, clubId: string | undefined) {
  if (clubId && match.homeClubId === clubId) return match.awayClubName;
  if (clubId && match.awayClubId === clubId) return match.homeClubName;
  return match.homeClubName;
}

function formatPosition(position: SquadPlayer['position'] | string) {
  const labels: Record<string, string> = {
    AM: 'MOC',
    CB: 'DC',
    CM: 'MC',
    DM: 'MDC',
    GK: 'GB',
    LB: 'DG',
    LM: 'MG',
    LW: 'AG',
    RB: 'DD',
    RM: 'MD',
    RWB: 'PDD',
    RW: 'AD',
    ST: 'BU',
    LWB: 'PDG',
  };
  return labels[position] ?? position;
}

function positionLongLabel(position: string) {
  const labels: Record<string, string> = {
    AM: 'Milieu offensif',
    CB: 'Défenseur central',
    CM: 'Milieu central',
    DM: 'Milieu défensif',
    GK: 'Gardien',
    LB: 'Latéral gauche',
    LWB: 'Piston gauche',
    LM: 'Milieu gauche',
    LW: 'Ailier gauche',
    RB: 'Latéral droit',
    RWB: 'Piston droit',
    RM: 'Milieu droit',
    RW: 'Ailier droit',
    ST: 'Avant-centre',
  };
  return labels[position] ?? 'Joueur';
}

function formatTransferSourceFilter(source: TransferMarketSourceFilter) {
  if (source === 'FREE_AGENT') return 'Joueurs libres';
  if (source === 'LISTED_BY_CLUB') return 'Mis en vente';
  return 'Tous';
}

const negotiationRoleOptions: TransferNegotiationRole[] = ['BACKUP', 'PROSPECT', 'ROTATION', 'IMPORTANT', 'KEY_PLAYER'];

function squadPlayerToNegotiationPlayer(player: SquadPlayer): TransferMarketPlayer {
  return {
    affordability: 'BUDGET_OK',
    age: player.age,
    arrivalLabel: 'Reste au club',
    arrivalMode: 'IMMEDIATE',
    attributes: player.attributes,
    clubCrestUrl: null,
    clubName: player.clubName,
    contractExpiresAt: player.contract?.expiresAt ?? null,
    displayName: player.displayName,
    id: player.id,
    negotiationStatusLabel: 'Renouvellement possible',
    overall: player.overall,
    position: player.position as TransferPlayerPosition,
    potential: player.potential,
    preferredFoot: player.preferredFoot,
    releaseClauseMinor: player.contract?.releaseClauseMinor ?? null,
    salaryMinor: player.contract?.salaryMinor ?? 0,
    source: 'FREE_AGENT',
    sourceLabel: 'Joueur du club',
    valueMinor: player.contract?.valueMinor ?? 0,
  };
}

function isContractInOneSeasonWindow(expiresAt: string | null, season: MySeason | null) {
  if (!expiresAt) return false;
  const expiry = new Date(expiresAt);
  if (Number.isNaN(expiry.getTime())) return false;
  const currentSeasonEndYear = resolveCurrentSeasonEndYear(season);
  const oneSeasonLimit = new Date(Date.UTC(currentSeasonEndYear + 1, 5, 30, 23, 59, 59));
  return expiry.getTime() <= oneSeasonLimit.getTime();
}

function formatContractSeasonWindow(expiresAt: string, season: MySeason | null) {
  const expiry = new Date(expiresAt);
  if (Number.isNaN(expiry.getTime())) return 'fin inconnue';
  const currentSeasonEndYear = resolveCurrentSeasonEndYear(season);
  if (expiry.getUTCFullYear() <= currentSeasonEndYear) {
    return 'fin saison actuelle';
  }
  return '1 saison restante';
}

function resolveCurrentSeasonEndYear(season: MySeason | null) {
  const seasonCodeYear = Number.parseInt(season?.season.code ?? '', 10);
  if (Number.isFinite(seasonCodeYear) && seasonCodeYear > 2000) {
    return seasonCodeYear;
  }
  const seasonNameYear = Number.parseInt(season?.season.name.match(/\d{4}/)?.[0] ?? '', 10);
  if (Number.isFinite(seasonNameYear) && seasonNameYear > 2000) {
    return seasonNameYear;
  }
  const now = new Date();
  return now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear();
}

function buildNegotiationDraftDefaults(player: TransferMarketPlayer | null, negotiation: TransferNegotiationView | null) {
  const active = negotiation?.negotiation;
  const valueMinor = player?.valueMinor ?? active?.player.marketValueMinor ?? 0;
  const transferFeeMinor = active?.transferFeeMinor ?? (player?.source === 'LISTED_BY_CLUB' ? player.valueMinor : 0);
  const salaryMinor = active?.salaryMinor ?? player?.salaryMinor ?? 0;
  const signingBonusMinor = active?.signingBonusMinor ?? Math.round(valueMinor * 0.08);
  const releaseClauseMinor = active?.releaseClauseMinor ?? player?.releaseClauseMinor ?? Math.round(valueMinor * 1.7);

  return {
    exchangePlayerId: active?.exchangePlayerId ?? null,
    releaseClauseText: releaseClauseMinor ? String(releaseClauseMinor) : '',
    role: active?.role ?? (player && player.potential >= 72 ? 'IMPORTANT' : 'ROTATION') as TransferNegotiationRole,
    salaryText: salaryMinor ? String(salaryMinor) : '',
    signingBonusText: signingBonusMinor ? String(signingBonusMinor) : '',
    transferFeeText: transferFeeMinor ? String(Math.max(1, Math.round(transferFeeMinor / 1_000_000))) : '',
    yearsText: String(active?.years ?? 3),
  };
}

function buildNegotiationTerms(input: {
  exchangePlayerId: string | null;
  isTransfer: boolean;
  releaseClauseText: string;
  role: TransferNegotiationRole;
  salaryText: string;
  signingBonusText: string;
  transferFeeText: string;
  yearsText: string;
}): TransferNegotiationTerms {
  return {
    exchangePlayerId: input.exchangePlayerId,
    releaseClauseMinor: parsePositiveInteger(input.releaseClauseText) ?? 0,
    role: input.role,
    salaryMinor: parsePositiveInteger(input.salaryText) ?? 0,
    signingBonusMinor: parsePositiveInteger(input.signingBonusText) ?? 0,
    transferFeeMinor: input.isTransfer ? parseTransferPriceLimitMinor(input.transferFeeText) ?? 0 : 0,
    years: Math.min(5, Math.max(1, parsePositiveInteger(input.yearsText) ?? 3)),
  };
}

function mergeNegotiationList(current: TransferNegotiationView[], next: TransferNegotiationView) {
  return [next, ...current.filter((item) => item.negotiation.id !== next.negotiation.id)];
}

function findBlockingNegotiationForPlayer(negotiations: TransferNegotiationView[], playerId: string) {
  return negotiations.find((item) => item.negotiation.playerId === playerId && isBlockingTransferNegotiationStatus(item.negotiation.status)) ?? null;
}

function hasActiveNegotiationForPlayer(negotiations: TransferNegotiationView[], playerId: string) {
  return negotiations.some((item) => item.negotiation.playerId === playerId && isActiveTransferNegotiationStatus(item.negotiation.status));
}

function isNegotiationVisibleToClub(view: TransferNegotiationView, clubId: string) {
  const negotiation = view.negotiation;
  if (negotiation.buyerClubId === clubId) return true;
  if (negotiation.sellerClubId === clubId) return true;
  return true;
}

function isSellerSaleFollowUpForClub(view: TransferNegotiationView, clubId: string) {
  const negotiation = view.negotiation;
  return negotiation.kind === 'TRANSFER' &&
    negotiation.sellerClubId === clubId &&
    negotiation.buyerClubId !== clubId &&
    (negotiation.stage === 'PLAYER' || negotiation.status === 'ACCEPTED');
}

function isNegotiationHistoryForClub(view: TransferNegotiationView, clubId: string) {
  return isTerminalNegotiationStatus(view.negotiation.status) || isSellerSaleFollowUpForClub(view, clubId);
}

function isNegotiationActiveForClub(view: TransferNegotiationView, clubId: string) {
  return !isNegotiationHistoryForClub(view, clubId);
}

function isNegotiationOpenableForClub(view: TransferNegotiationView, clubId: string) {
  return !isSellerSaleFollowUpForClub(view, clubId);
}

function hasAcceptedNegotiationForPlayer(negotiations: TransferNegotiationView[], playerId: string) {
  return negotiations.some((item) => item.negotiation.playerId === playerId && item.negotiation.status === 'ACCEPTED');
}

function estimateNegotiationCommitmentMinor(view: TransferNegotiationView) {
  const negotiation = view.negotiation;
  const transferCostMinor = negotiation.kind === 'TRANSFER'
    ? negotiation.transferFeeMinor + negotiation.cashAddonMinor
    : 0;
  return Math.max(0, transferCostMinor) + Math.max(0, negotiation.signingBonusMinor);
}

function isAcceptedContractRenewal(view: TransferNegotiationView) {
  return view.negotiation.kind === 'CONTRACT_RENEWAL' && view.negotiation.status === 'ACCEPTED';
}

function applyAcceptedRenewalToSquad(current: MySquad | undefined, view: TransferNegotiationView): MySquad | undefined {
  if (!isAcceptedContractRenewal(view) || !current) {
    return current;
  }

  const negotiation = view.negotiation;
  const expiresAt = addContractYearsIso(negotiation.acceptedAt ?? negotiation.updatedAt, negotiation.years ?? 3);

  return {
    ...current,
    players: current.players.map((player) => {
      if (player.id !== negotiation.playerId) {
        return player;
      }

      return {
        ...player,
        contract: {
          expiresAt,
          releaseClauseMinor: negotiation.releaseClauseMinor ?? player.contract?.releaseClauseMinor ?? null,
          salaryMinor: negotiation.salaryMinor ?? player.contract?.salaryMinor ?? 0,
          valueMinor: player.contract?.valueMinor ?? negotiation.player.marketValueMinor,
        },
      };
    }),
  };
}

function addContractYearsIso(baseValue: string | null, years: number) {
  const base = baseValue ? new Date(baseValue) : new Date();
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
  safeBase.setUTCFullYear(safeBase.getUTCFullYear() + years);
  return safeBase.toISOString();
}

function nextExchangePlayerId(players: SquadPlayer[], current: string | null) {
  const ids = [null, ...players.map((player) => player.id)];
  const index = ids.indexOf(current);
  return ids[(index + 1) % ids.length] ?? null;
}

function formatNegotiationRole(role: TransferNegotiationRole) {
  const labels: Record<TransferNegotiationRole, string> = {
    BACKUP: 'Remplaçant',
    IMPORTANT: 'Important',
    KEY_PLAYER: 'Joueur clé',
    PROSPECT: 'Espoir',
    ROTATION: 'Rotation',
  };
  return labels[role];
}

function formatNegotiationStatusLabel(status: TransferNegotiationView['negotiation']['status']) {
  const labels: Record<TransferNegotiationView['negotiation']['status'], string> = {
    ACCEPTED: 'Accord trouvé',
    CANCELLED: 'Annulée',
    CLUB_COUNTERED: 'Contre-proposition club',
    EXPIRED: 'Expirée',
    PLAYER_COUNTERED: 'Contre-proposition joueur',
    REJECTED: 'Refusée',
    WAITING_CLUB: 'Attente club',
    WAITING_PLAYER: 'Attente joueur',
  };
  return labels[status];
}

function formatNegotiationStatusLabelForView(view: TransferNegotiationView) {
  if (isInitialPlayerContractOfferNeeded(view)) return 'Offre joueur à envoyer';
  return formatNegotiationStatusLabel(view.negotiation.status);
}

function formatNegotiationStatusLabelForClub(view: TransferNegotiationView, clubId: string) {
  const negotiation = view.negotiation;
  const sellerSaleFollowUp = isSellerSaleFollowUpForClub(view, clubId);
  if (sellerSaleFollowUp && negotiation.status === 'WAITING_PLAYER') return 'En attente du joueur';
  if (sellerSaleFollowUp && negotiation.status === 'ACCEPTED') return "Joueur a accepté l'offre";
  if (sellerSaleFollowUp && negotiation.status === 'PLAYER_COUNTERED') return 'Accord club donné';
  return formatNegotiationStatusLabelForView(view);
}

function formatNegotiationDirectionLabel(view: TransferNegotiationView, clubId: string) {
  if (isSellerSaleFollowUpForClub(view, clubId)) return 'Joueur vendu';
  return view.negotiation.sellerClubId === clubId ? 'Offre reçue' : 'Offre envoyée';
}

function isInitialPlayerContractOfferNeeded(view: TransferNegotiationView) {
  return view.negotiation.kind === 'TRANSFER' &&
    view.negotiation.stage === 'PLAYER' &&
    view.negotiation.status === 'PLAYER_COUNTERED' &&
    !view.timeline.some((item) => item.actor === 'PLAYER_AGENT');
}

function getNegotiationStatusTone(status: TransferNegotiationView['negotiation']['status'], accent: string) {
  if (status === 'ACCEPTED') return '#99E600';
  if (status === 'REJECTED' || status === 'CANCELLED' || status === 'EXPIRED') return '#FF7F7F';
  if (status === 'CLUB_COUNTERED' || status === 'PLAYER_COUNTERED') return '#FFB870';
  return accent;
}

function isTerminalNegotiationStatus(status: TransferNegotiationView['negotiation']['status']) {
  return status === 'ACCEPTED' || status === 'CANCELLED' || status === 'EXPIRED' || status === 'REJECTED';
}

function isActiveTransferNegotiationStatus(status: TransferNegotiationView['negotiation']['status']) {
  return status === 'CLUB_COUNTERED' || status === 'PLAYER_COUNTERED' || status === 'WAITING_CLUB' || status === 'WAITING_PLAYER';
}

function isBlockingTransferNegotiationStatus(status: TransferNegotiationView['negotiation']['status']) {
  return status === 'ACCEPTED' || isActiveTransferNegotiationStatus(status);
}

function formatNegotiationActor(actor: TransferNegotiationView['timeline'][number]['actor']) {
  if (actor === 'BUYER_MANAGER') return 'Manager acheteur';
  if (actor === 'SELLER_CLUB') return 'Club vendeur';
  if (actor === 'PLAYER_AGENT') return 'Agent joueur';
  return 'Système';
}

function formatNegotiationDecision(decision: TransferNegotiationView['timeline'][number]['decision']) {
  if (decision === 'ACCEPT') return 'accepté';
  if (decision === 'COUNTER') return 'contre-offre';
  if (decision === 'REJECT') return 'refusé';
  if (decision === 'WALK_AWAY') return 'abandon';
  if (decision === 'CANCEL') return 'annulé';
  return 'offre';
}

function formatNegotiationResponseDue(value: string | null) {
  if (!value) return 'dans quelques heures';
  const dueAt = new Date(value);
  if (Number.isNaN(dueAt.getTime())) return 'dans quelques heures';
  return `vers ${dueAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
}

function formatTransferContractDate(value: string | null) {
  return value ? formatShortDate(value) : 'Libre';
}

function formatPreferredFoot(value: TransferMarketPlayer['preferredFoot']) {
  if (value === 'LEFT') return 'Gauche';
  if (value === 'BOTH') return 'Deux pieds';
  return 'Droit';
}

function nextTransferFilter<T>(items: T[], current: T): T {
  const index = items.indexOf(current);
  return items[(index + 1) % items.length] ?? items[0] ?? current;
}

function normalizeTransferSearchText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function parsePositiveInteger(value: string) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function normalizeTransferNumberInput(value: string, allowDecimal = false) {
  if (!allowDecimal) {
    return value.replace(/\D/g, '');
  }

  const normalized = value.replace(/[^\d,.]/g, '').replace(/,/g, '.');
  const [whole = '', ...decimalParts] = normalized.split('.');
  if (!decimalParts.length) {
    return whole;
  }
  return `${whole}.${decimalParts.join('')}`;
}

function parseTransferPriceLimitMinor(value: string) {
  const normalized = value.trim().replace(',', '.').replace(/\s/g, '');
  const parsed = Number.parseFloat(normalized);
  if (parsed === null) return null;
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed >= 10_000 ? Math.round(parsed) : Math.round(parsed * 1_000_000);
}

function clampPercent(value: number) {
  return Math.min(100, Math.max(0, value));
}

function updateFinanceTicketDraft(
  draft: FinanceTicketSettings,
  key: FinanceTicketKey,
  delta: number,
  range: FinanceRange,
): FinanceTicketSettings {
  return {
    ...draft,
    [key]: clampFinanceValue(draft[key] + delta, range),
  };
}

function updateFinanceBonusDraft(
  draft: FinanceMatchBonuses,
  key: FinanceBonusKey,
  delta: number,
  range: FinanceRange,
): FinanceMatchBonuses {
  return {
    ...draft,
    [key]: clampFinanceValue(draft[key] + delta, range),
  };
}

function clampFinanceValue(value: number, range: FinanceRange) {
  return Math.max(range.minMinor, Math.min(range.maxMinor, Math.round(value)));
}

function buildFallbackFinanceGuidance(
  finance: FinanceOffice | null,
  club: Club | null,
  facilities: FacilitiesOffice | null,
): FinanceGuidance {
  const economy = club?.economySummary;
  const budgetMinor = finance?.accounting.budgetMinor ?? economy?.budgetMinor ?? club?.budgetMinor ?? 0;
  const maintenanceMinor = finance?.accounting.maintenanceMinor ?? facilities?.maintenanceMinor ?? economy?.maintenanceMinor ?? 0;
  const seasonSalaryDueMinor = finance?.accounting.seasonSalaryDueMinor ?? economy?.monthlySalaryBill ?? 0;
  const projectedNetAfterSeasonSalaryMinor = finance?.accounting.projectedNetAfterSeasonSalaryMinor ?? economy?.netBalanceMinor ?? 0;
  const safetyReserveMinor =
    Math.round(seasonSalaryDueMinor * 0.55) + maintenanceMinor * 2 + Math.max(0, -projectedNetAfterSeasonSalaryMinor);
  const safeTransferBudgetMinor = Math.max(0, Math.min(Math.max(0, budgetMinor - safetyReserveMinor), Math.round(budgetMinor * 0.35)));
  const ticketSettings = finance?.ticketSettings;
  const bonuses = finance?.matchBonuses;

  return {
    matchBonusBounds: {
      draw: {
        maxMinor: 10_000,
        minMinor: 0,
        recommendedMinor: bonuses?.drawBonusMinor ?? 4_000,
      },
      win: {
        maxMinor: 30_000,
        minMinor: 0,
        recommendedMinor: bonuses?.winBonusMinor ?? 12_000,
      },
    },
    rewards: {
      algeriaCupWinnerMinor: 3_000_000,
      championMinor: 320_000,
      promotionMinor: 240_000,
      runnerUpMinor: 190_000,
      thirdPlaceMinor: 110_000,
      wilayaCupWinnerMinor: 220_000,
    },
    ticketBounds: {
      algeriaCup: {
        maxMinor: 450,
        minMinor: 120,
        recommendedMinor: ticketSettings?.algeriaCupTicketPriceMinor ?? 210,
      },
      championship: {
        maxMinor: 250,
        minMinor: 80,
        recommendedMinor: ticketSettings?.championshipTicketPriceMinor ?? economy?.stadiumTicketPriceMinor ?? 150,
      },
      wilayaCup: {
        maxMinor: 300,
        minMinor: 100,
        recommendedMinor: ticketSettings?.wilayaCupTicketPriceMinor ?? 180,
      },
    },
    transferPlan: {
      averageTargetPlayerValueMinor: Math.round(safeTransferBudgetMinor / 5),
      maxSuggestedSignings: 5,
      safeTransferBudgetMinor,
      safetyReserveMinor,
    },
  };
}

function getSponsorVisual(sponsor: FinanceSponsorOffer) {
  if (sponsor.id === 'SONATRAK') {
    return {
      background: 'rgba(255,159,110,0.18)',
      border: 'rgba(255,159,110,0.65)',
      logo: 'ST',
      text: '#FFB870',
    };
  }
  if (sponsor.id === 'CIVITAF') {
    return {
      background: 'rgba(99,214,255,0.16)',
      border: 'rgba(99,214,255,0.62)',
      logo: 'CV',
      text: '#63D6FF',
    };
  }

  return {
    background: 'rgba(153,230,0,0.18)',
    border: 'rgba(153,230,0,0.68)',
    logo: 'MZ',
    text: '#99E600',
  };
}

function getSponsorPayoutLabel(sponsor: FinanceSponsorOffer) {
  if (sponsor.contractType === 'WIN_BONUS') return 'Prime par victoire';
  if (sponsor.contractType === 'WEEKLY') return 'Versement régulier';
  return 'Contrat saison';
}

function getSponsorFallbackDescription(sponsor: FinanceSponsorOffer) {
  if (sponsor.contractType === 'WIN_BONUS') return 'Sponsor performance : tu gagnes quand ton équipe gagne.';
  if (sponsor.contractType === 'WEEKLY') return 'Sponsor régulier pour lisser les charges de la saison.';
  return 'Sponsor stable pour sécuriser le début de saison.';
}

function getActiveCupRewardMinor(finance: FinanceOffice | null, guidance: FinanceGuidance) {
  const label = finance?.activeCupTicket.label ?? '';
  if (label.includes('Algérie')) return guidance.rewards.algeriaCupWinnerMinor;
  return guidance.rewards.wilayaCupWinnerMinor;
}

function estimateFinanceTicketIncome(club: Club | null, ticketPriceMinor: number) {
  const economy = club?.economySummary;
  const capacity = economy?.stadiumCapacity ?? 1_500;
  const attendanceRate = 0.35;
  const concessionRate = 0.08;
  const attendance = Math.round(capacity * attendanceRate);
  const ticketRevenueMinor = attendance * Math.max(0, ticketPriceMinor);

  return Math.round(ticketRevenueMinor + ticketRevenueMinor * concessionRate);
}

function formatCompactRange(range: FinanceRange) {
  return `${formatCompactMoney(range.minMinor)} à ${formatCompactMoney(range.maxMinor)}`;
}

function formatOrdinal(value: number) {
  return value === 1 ? '1er' : `${value}e`;
}

function formatSignedNumber(value: number) {
  return value > 0 ? `+${value}` : String(value);
}

function formatTicket(value: number) {
  return `${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD`;
}

function formatSignedMoney(value: number) {
  const prefix = value >= 0 ? '+' : '';
  return `${prefix}${formatCompactMoney(value)}`;
}

function formatCompactMoney(value: number) {
  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  if (absolute >= 1_000_000) {
    const millions = absolute / 1_000_000;
    const formatted = millions.toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${sign}${formatted} M DZD`;
  }

  return `${sign}${Math.round(absolute).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD`;
}

function formatShortDate(value: string | Date) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'date inconnue';
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

const styles = StyleSheet.create({
  achievementCategoryCard: { backgroundColor: 'rgba(4,20,34,0.9)', borderColor: 'rgba(145,185,225,0.32)', borderRadius: 8, borderWidth: 1, flexBasis: '48%', flexGrow: 1, minWidth: 255 },
  achievementCategoryGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  achievementCategoryHeader: { alignItems: 'center', flexDirection: 'row', gap: 8, marginBottom: 7 },
  achievementCategoryIcon: { alignItems: 'center', backgroundColor: 'rgba(8,30,50,0.72)', borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  achievementCategoryMeta: { color: '#AFC0D0', fontWeight: '800' },
  achievementCategoryTitleBlock: { flex: 1, minWidth: 0 },
  achievementDescription: { color: '#AFC0D0', fontWeight: '700' },
  achievementItemList: { flex: 1 },
  achievementProgressFill: { borderRadius: 999, height: '100%' },
  achievementProgressRow: { alignItems: 'center', flexDirection: 'row', gap: 7, marginTop: 5 },
  achievementProgressText: { fontWeight: '900', maxWidth: 68, textAlign: 'right' },
  achievementProgressTrack: { backgroundColor: 'rgba(232,243,255,0.12)', borderRadius: 999, flex: 1, height: 5, overflow: 'hidden' },
  achievementRow: { backgroundColor: 'rgba(8,30,50,0.62)', borderColor: 'rgba(145,185,225,0.24)', borderRadius: 8, borderWidth: 1 },
  achievementRowTop: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  achievementScrollContent: { paddingBottom: 12 },
  achievementStatus: { fontWeight: '900', maxWidth: 76, textAlign: 'right' },
  achievementText: { flex: 1, minWidth: 0 },
  achievementTitle: { color: '#FFFFFF', fontWeight: '900' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,8,18,0.42)' },
  background: { flex: 1 },
  backButton: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.78)', borderColor: 'rgba(220,235,255,0.45)', borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  clubChip: { backgroundColor: 'rgba(4,20,34,0.78)', borderRadius: 999, borderWidth: 1, maxWidth: 170 },
  clubChipText: { fontWeight: '900' },
  content: { flex: 1, width: '100%' },
  contractNegotiationRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    justifyContent: 'space-between',
  },
  contractNegotiationStatus: { fontWeight: '900', maxWidth: 96, textAlign: 'right' },
  contractRenewalDateColumn: { color: '#AFC0D0', fontWeight: '900', textAlign: 'center', textTransform: 'uppercase', width: 42 },
  contractRenewalDateValue: { color: '#EAF3FF', fontWeight: '900', textAlign: 'center', width: 42 },
  contractRenewalHeader: {
    alignItems: 'center',
    borderBottomColor: 'rgba(145,185,225,0.18)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingBottom: 5,
  },
  contractRenewalMoneyColumn: { color: '#AFC0D0', fontWeight: '900', textAlign: 'right', textTransform: 'uppercase', width: 72 },
  contractRenewalMoneyValue: { fontWeight: '900', textAlign: 'right', width: 72 },
  contractRenewalPlayerCell: { flex: 1, minWidth: 0 },
  contractRenewalPlayerColumn: { color: '#AFC0D0', flex: 1, fontWeight: '900', textTransform: 'uppercase' },
  contractRenewalRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
  },
  contractRenewalSmallColumn: { color: '#AFC0D0', fontWeight: '900', textAlign: 'center', textTransform: 'uppercase', width: 34 },
  contractRenewalSmallValue: { color: '#EAF3FF', fontWeight: '900', textAlign: 'center', width: 34 },
  detailLabel: { color: '#FFFFFF', fontWeight: '900' },
  detailRow: { alignItems: 'center', borderBottomColor: 'rgba(145,185,225,0.12)', borderBottomWidth: 1, flexDirection: 'row', gap: 8, minHeight: 25, paddingBottom: 4 },
  detailRowPressable: { borderColor: 'rgba(99,214,255,0.26)', borderRadius: 6, borderWidth: 1, paddingHorizontal: 5, paddingTop: 4 },
  detailSub: { color: '#AFC0D0', fontWeight: '700' },
  detailText: { flex: 1, minWidth: 0 },
  detailValue: { fontWeight: '900', maxWidth: 118, textAlign: 'right' },
  eyebrow: { fontWeight: '900', textTransform: 'uppercase' },
  civitafDot: { borderRadius: 999, height: 5, width: 5 },
  civitafMark: { alignItems: 'center', gap: 1 },
  civitafRing: { alignItems: 'center', borderRadius: 999, borderWidth: 2, justifyContent: 'center' },
  financeActionButton: { alignItems: 'center', borderRadius: 7, flexDirection: 'row', gap: 6, justifyContent: 'center' },
  financeActionText: { color: '#061421', fontWeight: '900', textTransform: 'uppercase' },
  financeControl: { backgroundColor: 'rgba(8,30,50,0.62)', borderColor: 'rgba(145,185,225,0.24)', borderRadius: 8, borderWidth: 1, flex: 1, minWidth: 160 },
  financeControlGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  financeControlHeader: { alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'space-between' },
  financeControlLabel: { color: '#FFFFFF', fontWeight: '900' },
  financeControlRange: { color: '#AFC0D0', fontWeight: '800' },
  financeControlValue: { flex: 1, fontWeight: '900', textAlign: 'center' },
  financeErrorText: { color: '#FFB870', fontWeight: '800' },
  financeHalfPanel: { flex: 1, minWidth: 230 },
  financeInfoDetail: { color: '#AFC0D0', fontWeight: '700' },
  financeInfoLabel: { color: '#C9D7E5', fontWeight: '900' },
  financeInfoRow: { alignItems: 'center', borderBottomColor: 'rgba(145,185,225,0.12)', borderBottomWidth: 1, flexDirection: 'row', gap: 8, minHeight: 25, paddingBottom: 4 },
  financeInfoRowCompact: { minHeight: 18, paddingBottom: 2 },
  financeInfoText: { flex: 1, minWidth: 0 },
  financeInfoValue: { fontWeight: '900', maxWidth: 130, textAlign: 'right' },
  financeMiniCard: { backgroundColor: 'rgba(4,20,34,0.9)', borderRadius: 8, borderWidth: 1, flex: 1, minWidth: 0 },
  financeMiniDetail: { color: '#AFC0D0', fontWeight: '800' },
  financeMiniHeader: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  financeMiniLabel: { color: '#C9D7E5', fontWeight: '900', textTransform: 'uppercase' },
  financeMiniValue: { fontWeight: '900' },
  financeMutedText: { color: '#AFC0D0', fontWeight: '800' },
  financePanel: { backgroundColor: 'rgba(4,20,34,0.9)', borderColor: 'rgba(145,185,225,0.32)', borderRadius: 8, borderWidth: 1 },
  financePanelTitle: { color: '#FFFFFF', fontWeight: '900' },
  financePanelTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  financeScrollContent: { paddingBottom: 12 },
  financeStepper: { alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 6 },
  financeStepButton: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.82)', borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  financeSummaryGrid: { flexDirection: 'row' },
  financeTwoColumn: { flexDirection: 'row', flexWrap: 'wrap' },
  header: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  headerEyebrow: { fontWeight: '900', textTransform: 'uppercase' },
  headerText: { flex: 1, minWidth: 0 },
  headerTitle: { color: '#FFFFFF', fontWeight: '900' },
  heroDescription: { color: '#C9D7E5', fontWeight: '700' },
  heroIcon: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.72)', borderRadius: 10, borderWidth: 1, justifyContent: 'center' },
  heroPanel: { alignItems: 'center', backgroundColor: 'rgba(4,20,34,0.92)', borderRadius: 8, borderWidth: 1, flexDirection: 'row', gap: 10 },
  heroText: { flex: 1, minWidth: 0 },
  heroTitle: { color: '#FFFFFF', fontWeight: '900' },
  metricCard: { backgroundColor: 'rgba(4,20,34,0.9)', borderRadius: 8, borderWidth: 1, flex: 1, minWidth: 0 },
  metricDetail: { color: '#AFC0D0', fontWeight: '800' },
  metricGrid: { flexDirection: 'row' },
  metricLabel: { color: '#AFC0D0', fontWeight: '900', textTransform: 'uppercase' },
  metricValue: { fontWeight: '900' },
  mobilizBar: { borderRadius: 999, width: 4 },
  mobilizBars: { alignItems: 'flex-end', flexDirection: 'row', gap: 2, height: 16 },
  mobilizMark: { alignItems: 'center', gap: 1 },
  mailActionRow: { flexDirection: 'row', flexWrap: 'wrap' },
  mailBodyScroll: { maxHeight: 120 },
  mailBodyText: { color: '#EAF3FF', fontWeight: '700' },
  mailModalBackdrop: { alignItems: 'center', backgroundColor: 'rgba(0,5,15,0.66)', flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  mailModalCard: { backgroundColor: 'rgba(3,19,34,0.98)', borderColor: 'rgba(99,214,255,0.48)', borderRadius: 10, borderWidth: 1, gap: 9, width: '100%' },
  mailModalCloseButton: { alignItems: 'center', backgroundColor: 'rgba(8,30,50,0.9)', borderColor: 'rgba(232,243,255,0.35)', borderRadius: 999, borderWidth: 1, height: 28, justifyContent: 'center', width: 28 },
  mailModalHeader: { alignItems: 'center', flexDirection: 'row', gap: 10, justifyContent: 'space-between' },
  mailModalMeta: { color: '#63D6FF', fontWeight: '800' },
  mailModalTitle: { color: '#FFFFFF', fontWeight: '900' },
  mailModalTitleBlock: { flex: 1, minWidth: 0 },
  mailPrimaryAction: { alignItems: 'center', backgroundColor: '#63D6FF', borderColor: 'rgba(214,246,255,0.75)', borderRadius: 7, borderWidth: 1, flex: 1, flexDirection: 'row', gap: 5, justifyContent: 'center', minWidth: 130 },
  mailPrimaryActionText: { color: '#061421', fontWeight: '900', textTransform: 'uppercase' },
  mailSecondaryAction: { alignItems: 'center', backgroundColor: 'rgba(8,30,50,0.84)', borderColor: 'rgba(232,243,255,0.28)', borderRadius: 7, borderWidth: 1, flexDirection: 'row', gap: 5, justifyContent: 'center', minWidth: 118, paddingHorizontal: 8 },
  mailSecondaryActionText: { color: '#EAF3FF', fontWeight: '900', textTransform: 'uppercase' },
  mailSummaryBox: { backgroundColor: 'rgba(99,214,255,0.12)', borderColor: 'rgba(99,214,255,0.32)', borderRadius: 8, borderWidth: 1 },
  mailSummaryText: { color: '#FFFFFF', fontWeight: '800' },
  disabledAction: { opacity: 0.55 },
  pressedSoft: { opacity: 0.72 },
  rowList: { flex: 1 },
  screen: { flex: 1, overflow: 'hidden' },
  scroll: { flex: 1, minHeight: 0 },
  scrollContent: { paddingBottom: 10 },
  sectionCard: { backgroundColor: 'rgba(4,20,34,0.9)', borderColor: 'rgba(145,185,225,0.32)', borderRadius: 8, borderWidth: 1, flexBasis: '48%', flexGrow: 1, minWidth: 0 },
  sectionGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', gap: 6, marginBottom: 7 },
  sectionMark: { borderRadius: 999, height: 8, width: 8 },
  sectionTitle: { color: '#FFFFFF', fontWeight: '900' },
  transferEmptyState: {
    backgroundColor: 'rgba(4,20,34,0.9)',
    borderColor: 'rgba(145,185,225,0.32)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  transferFilterFooter: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  transferFilterHeader: { alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  transferFilterPanel: {
    backgroundColor: 'rgba(4,20,34,0.9)',
    borderColor: 'rgba(145,185,225,0.32)',
    borderRadius: 8,
    borderWidth: 1,
  },
  transferInputGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  transferInfoLabel: { color: '#AFC0D0', fontWeight: '900', textTransform: 'uppercase' },
  transferInfoPill: {
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderRadius: 8,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: 120,
  },
  transferInfoStrip: { flexDirection: 'row', flexWrap: 'wrap' },
  transferInfoValue: { fontWeight: '900' },
  transferAttributeCard: {
    backgroundColor: 'rgba(4,20,34,0.86)',
    borderColor: 'rgba(145,185,225,0.22)',
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 170,
  },
  transferAttributeCardTitle: { color: '#FFFFFF', fontWeight: '900' },
  transferAttributeFill: { borderRadius: 999, height: '100%' },
  transferAttributeIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.11)',
    borderColor: 'rgba(141,235,47,0.32)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  transferAttributeLabel: { color: '#C4D3E4', fontWeight: '800' },
  transferAttributeLabelRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  transferAttributeLine: { gap: 3 },
  transferAttributeTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  transferAttributeTrack: { backgroundColor: 'rgba(234,243,255,0.12)', borderRadius: 999, overflow: 'hidden' },
  transferAttributeValue: { fontWeight: '900' },
  transferAttributesGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  transferAttributesHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  transferAttributesMeta: { color: '#AFC0D0', fontWeight: '800' },
  transferAttributesSection: {
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderColor: 'rgba(145,185,225,0.24)',
    borderRadius: 8,
    borderWidth: 1,
    padding: 8,
  },
  transferAttributesTitle: { color: '#FFFFFF', fontWeight: '900' },
  transferContractGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  transferContractItem: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderColor: 'rgba(145,185,225,0.22)',
    borderRadius: 8,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: 115,
  },
  transferContractLabel: { color: '#AFC0D0', fontWeight: '900', marginTop: 3, textTransform: 'uppercase' },
  transferContractValue: { fontWeight: '900', marginTop: 2 },
  transferClubCrest: {
    backgroundColor: 'rgba(234,243,255,0.08)',
    borderColor: 'rgba(234,243,255,0.18)',
    borderRadius: 5,
    borderWidth: 1,
    flexShrink: 0,
  },
  transferCardScroll: { flex: 1, minHeight: 0 },
  transferCompactHeader: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,20,34,0.92)',
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 0,
    flexDirection: 'row',
  },
  transferCompactTitle: { color: '#FFFFFF', fontWeight: '900' },
  transferCompactTitleBlock: { minWidth: 118 },
  transferDashboard: { flex: 1, minHeight: 0 },
  transferDetailModal: {
    backgroundColor: 'rgba(3,19,34,0.98)',
    borderRadius: 10,
    borderWidth: 1,
    gap: 9,
    maxHeight: '92%',
    width: '92%',
  },
  transferDetailMetric: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.66)',
    borderColor: 'rgba(145,185,225,0.22)',
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 92,
  },
  transferDetailMetricLabel: { color: '#AFC0D0', fontWeight: '900', marginTop: 2, textTransform: 'uppercase' },
  transferDetailMetricValue: { fontWeight: '900', marginTop: 1 },
  transferFilterStack: {},
  transferFiltersColumn: { minWidth: 0 },
  transferGoNegotiationsButton: {
    alignItems: 'center',
    borderRadius: 7,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
  },
  transferGoNegotiationsText: { color: '#061421', fontWeight: '900', textTransform: 'uppercase' },
  transferHeaderChip: {
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minWidth: 100,
  },
  transferHeaderChipGroup: { flex: 1, flexDirection: 'row', minWidth: 0 },
  transferHeaderChipLabel: { color: '#AFC0D0', fontWeight: '900', textTransform: 'uppercase' },
  transferHeaderChipValue: { fontWeight: '900' },
  transferJersey: {
    alignItems: 'center',
    backgroundColor: 'rgba(3,18,30,0.72)',
    borderColor: 'rgba(141,235,47,0.24)',
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
  },
  transferJerseyNumber: { color: '#FFFFFF', fontWeight: '900', textAlign: 'center' },
  transferJerseyPosition: { color: '#AFC0D0', fontWeight: '900', textAlign: 'center' },
  transferJerseyTextLayer: { alignItems: 'center', gap: 1, position: 'absolute' },
  transferListColumn: {
    color: '#AFC0D0',
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
    width: 30,
  },
  transferListColumnValue: {
    fontWeight: '900',
    textAlign: 'center',
    width: 30,
  },
  transferListHeader: {
    alignItems: 'center',
    borderBottomColor: 'rgba(145,185,225,0.18)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 7,
    paddingBottom: 5,
  },
  transferListHeaderText: {
    color: '#AFC0D0',
    flex: 1,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  transferListBadge: {
    borderRadius: 999,
    borderWidth: 1,
    fontWeight: '900',
    overflow: 'hidden',
  },
  transferListBadgeRow: { flexDirection: 'row', flexWrap: 'wrap' },
  transferListIdentityCell: { alignItems: 'center', flexDirection: 'row', gap: 6, minWidth: 0 },
  transferListMainCell: { flex: 1, minWidth: 0 },
  transferListNameBlock: { flex: 1, minWidth: 0 },
  transferListPanel: {
    backgroundColor: 'rgba(4,20,34,0.9)',
    borderColor: 'rgba(145,185,225,0.32)',
    borderRadius: 8,
    borderWidth: 1,
  },
  transferListPositionColumn: {
    color: '#AFC0D0',
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
    width: 34,
  },
  transferListPositionValue: {
    color: '#EAF3FF',
    fontWeight: '900',
    textAlign: 'center',
    width: 34,
  },
  transferListRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(145,185,225,0.12)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 7,
    minHeight: 38,
  },
  transferNoticeBar: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 0,
    flexDirection: 'row',
    gap: 6,
  },
  transferListRatingColumn: {
    color: '#AFC0D0',
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
    width: 52,
  },
  transferListRatingValue: {
    fontWeight: '900',
    textAlign: 'center',
    width: 52,
  },
  transferListWideColumn: {
    color: '#AFC0D0',
    fontWeight: '900',
    textAlign: 'right',
    textTransform: 'uppercase',
    width: 78,
  },
  transferListWideValue: {
    fontWeight: '900',
    textAlign: 'right',
    width: 78,
  },
  transferListStatusColumn: {
    color: '#AFC0D0',
    fontWeight: '900',
    textAlign: 'left',
    textTransform: 'uppercase',
    width: 84,
  },
  transferListStatusSource: { fontWeight: '900', textTransform: 'uppercase' },
  transferListStatusText: { color: '#C4D3E4', fontWeight: '800' },
  transferListStatusValue: {
    justifyContent: 'center',
    minWidth: 0,
    width: 84,
  },
  transferMarketPanel: {
    backgroundColor: 'rgba(4,20,34,0.9)',
    borderRadius: 8,
    borderWidth: 1,
  },
  transferExchangeBox: {
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderColor: 'rgba(145,185,225,0.24)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
  },
  transferNegotiationActionDock: {
    borderTopWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  transferNegotiationActionRow: { flexDirection: 'row', flexWrap: 'wrap' },
  transferNegotiationClubName: { color: '#FFFFFF', fontWeight: '900' },
  transferNegotiationClubParties: { alignItems: 'stretch', flexDirection: 'row' },
  transferNegotiationClubParty: {
    backgroundColor: 'rgba(8,30,50,0.66)',
    borderColor: 'rgba(145,185,225,0.22)',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  transferNegotiationClubShell: {},
  transferNegotiationDealBody: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  transferNegotiationDealCard: {
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  transferNegotiationDealHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  transferNegotiationFeeBlock: {
    alignItems: 'flex-end',
    minWidth: 120,
  },
  transferNegotiationFeeValue: { fontWeight: '900', textAlign: 'right' },
  transferNegotiationFormGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  transferNegotiationFormCard: {
    backgroundColor: 'rgba(3,18,30,0.66)',
    borderColor: 'rgba(145,185,225,0.22)',
    borderRadius: 8,
    borderWidth: 1,
  },
  transferNegotiationHandshakeMark: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(249,200,64,0.1)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  transferNegotiationHint: { fontWeight: '800' },
  transferNegotiationInlineAction: { alignItems: 'stretch' },
  transferNegotiationList: {},
  transferNegotiationModal: {
    backgroundColor: 'rgba(4,20,34,0.98)',
    borderRadius: 8,
    borderWidth: 1,
    maxHeight: '92%',
    maxWidth: 720,
    width: '94%',
  },
  transferNegotiationOfferGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  transferNegotiationOfferTile: {
    backgroundColor: 'rgba(8,30,50,0.58)',
    borderColor: 'rgba(145,185,225,0.2)',
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: '23%',
    flexGrow: 1,
    minWidth: 116,
  },
  transferNegotiationOfferValue: { fontWeight: '900', marginTop: 4 },
  transferNegotiationPanel: {
    backgroundColor: 'rgba(4,20,34,0.9)',
    borderColor: 'rgba(145,185,225,0.32)',
    borderRadius: 8,
    borderWidth: 1,
  },
  transferNegotiationPlayerInfo: { flex: 1, minWidth: 0 },
  transferNegotiationPlayerName: { color: '#FFFFFF', fontWeight: '900' },
  transferNegotiationPlayerRating: {
    alignItems: 'center',
    backgroundColor: 'rgba(3,18,30,0.86)',
    borderRadius: 999,
    borderWidth: 2,
    justifyContent: 'center',
  },
  transferNegotiationRatingLabel: { color: '#AFC0D0', fontWeight: '900', textTransform: 'uppercase' },
  transferNegotiationRatingValue: { fontWeight: '900' },
  transferNegotiationRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  transferNegotiationScroll: { flexShrink: 1, minHeight: 0 },
  transferNegotiationStageBadge: {
    borderRadius: 999,
  },
  transferNegotiationStageBadgeText: { color: '#061421', fontWeight: '900', textTransform: 'uppercase' },
  transferNegotiationStatus: { fontWeight: '900', maxWidth: 150, textAlign: 'right' },
  transferNegotiationSummary: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  transferNegotiationText: { flex: 1, minWidth: 0 },
  transferTimelineBox: {
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderColor: 'rgba(145,185,225,0.24)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  transferTimelineMessage: { color: '#EAF3FF', fontWeight: '800' },
  transferTimelineRow: {
    borderTopColor: 'rgba(145,185,225,0.18)',
    borderTopWidth: 1,
    gap: 2,
    paddingTop: 5,
  },
  transferNegotiateButton: {
    alignItems: 'center',
    borderRadius: 7,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
  },
  transferNegotiateText: { color: '#061421', fontWeight: '900', textTransform: 'uppercase' },
  transferNumberInput: { color: '#EAF3FF', fontWeight: '900', padding: 0 },
  transferNumberInputWrap: {
    backgroundColor: 'rgba(8,30,50,0.7)',
    borderColor: 'rgba(145,185,225,0.26)',
    borderRadius: 8,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: 110,
  },
  transferPanelHeader: { alignItems: 'center', flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  transferPageButton: {
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderRadius: 999,
    borderWidth: 1,
  },
  transferPageButtonText: { fontWeight: '900', textTransform: 'uppercase' },
  transferPageText: { color: '#EAF3FF', fontWeight: '900' },
  transferPaginationRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  transferPlayerIdentity: { flex: 1, minWidth: 0 },
  transferPlayerLastName: { color: '#FFFFFF', fontWeight: '900' },
  transferPlayerRoleLine: { color: '#C4D3E4', fontWeight: '800' },
  transferPlayersColumn: { minWidth: 0 },
  transferPlayerActionBar: {
    alignItems: 'center',
    borderTopWidth: 1,
    flexDirection: 'row',
  },
  transferPlayerHeroBody: { flex: 1, minWidth: 0 },
  transferPlayerHeroCard: {
    backgroundColor: 'rgba(8,30,50,0.66)',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
  },
  transferPlayerHeroCrest: {
    backgroundColor: 'rgba(234,243,255,0.08)',
    borderColor: 'rgba(234,243,255,0.18)',
    borderRadius: 8,
    borderWidth: 1,
  },
  transferPlayerHeroIdentity: { flex: 1, minWidth: 0 },
  transferPlayerHeroName: { color: '#FFFFFF', fontWeight: '900' },
  transferPlayerHeroRole: { color: '#C4D3E4', fontWeight: '800' },
  transferPlayerHeroTop: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  transferPlayerInfoGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  transferPlayerMainRating: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.13)',
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
  },
  transferPlayerMainRatingValue: { color: '#FFFFFF', fontWeight: '900', textAlign: 'center' },
  transferPlayerMiniRating: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderRadius: 8,
    borderWidth: 1,
  },
  transferPlayerMiniRatingValue: { fontWeight: '900', textAlign: 'center' },
  transferPlayerProfileModal: {
    backgroundColor: 'rgba(3,19,34,0.98)',
    borderRadius: 10,
    borderWidth: 1,
    gap: 9,
    maxHeight: '92%',
    maxWidth: 720,
    padding: 10,
    width: '92%',
  },
  transferPlayerProfileScroll: { flexGrow: 0 },
  transferPlayerRatingLabel: { color: '#AFC0D0', fontWeight: '900', textAlign: 'center', textTransform: 'uppercase' },
  transferPlayerRatingStack: { alignItems: 'stretch', flexShrink: 0 },
  transferPlayerSection: {
    backgroundColor: 'rgba(8,30,50,0.5)',
    borderColor: 'rgba(145,185,225,0.18)',
    borderRadius: 8,
    borderWidth: 1,
  },
  transferPlayerSectionMark: {
    backgroundColor: '#8DEB2F',
    borderRadius: 999,
    height: 8,
    width: 3,
  },
  transferPlayerSectionTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  transferPlayerSheetHero: {
    backgroundColor: 'rgba(8,30,50,0.58)',
    borderColor: 'rgba(145,185,225,0.22)',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
  },
  transferPlayerTag: {
    borderRadius: 999,
    borderWidth: 1,
    fontWeight: '900',
    overflow: 'hidden',
    textTransform: 'uppercase',
  },
  transferPlayerTagRow: { flexDirection: 'row', flexWrap: 'wrap' },
  transferPlayerCardExpensive: { borderColor: 'rgba(255,184,112,0.55)' },
  transferPotentialValue: { fontWeight: '900' },
  transferProfileLabel: { color: '#AFC0D0', fontWeight: '900', textTransform: 'uppercase' },
  transferProfileLabelRow: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  transferProfileRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  transferProfileSection: {
    backgroundColor: 'rgba(8,30,50,0.5)',
    borderColor: 'rgba(145,185,225,0.18)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 7,
  },
  transferProfileTile: {
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderColor: 'rgba(145,185,225,0.18)',
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: '31%',
    flexGrow: 1,
    minWidth: 116,
  },
  transferProfileTileLabel: { color: '#AFC0D0', fontWeight: '900', textTransform: 'uppercase' },
  transferProfileTileLabelRow: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  transferProfileTileValue: { fontWeight: '900', marginTop: 4 },
  transferProfileValue: { color: '#FFFFFF', fontWeight: '900', maxWidth: '55%', textAlign: 'right' },
  transferRatingCaption: { color: '#AFC0D0', fontWeight: '900', textTransform: 'uppercase' },
  transferRatingCircle: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.14)',
    borderColor: 'rgba(141,235,47,0.45)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  transferRatingLine: { alignItems: 'center', flexDirection: 'row' },
  transferRatingValue: { color: '#FFFFFF', fontWeight: '900' },
  transferResetButton: {
    backgroundColor: 'rgba(8,30,50,0.62)',
    borderRadius: 999,
    borderWidth: 1,
  },
  transferResetText: { fontWeight: '900', textTransform: 'uppercase' },
  transferScrollContent: { paddingBottom: 12 },
  transferQuickFilterButton: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexGrow: 1,
    justifyContent: 'center',
  },
  transferQuickFilterRow: { flexDirection: 'row', flexWrap: 'wrap' },
  transferQuickFilterText: { fontWeight: '900', textTransform: 'uppercase' },
  transferQuickPanel: {
    backgroundColor: 'rgba(4,20,34,0.9)',
    borderColor: 'rgba(145,185,225,0.32)',
    borderRadius: 8,
    borderWidth: 1,
  },
  transferSearchClearButton: {
    alignItems: 'center',
    borderRadius: 999,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  transferSearchInput: { color: '#EAF3FF', flex: 1, fontWeight: '900', padding: 0 },
  transferSearchInputWrap: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.7)',
    borderColor: 'rgba(145,185,225,0.26)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
  },
  transferSelectButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.7)',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minWidth: 150,
  },
  transferSelectLabel: { color: '#AFC0D0', fontWeight: '900', textTransform: 'uppercase' },
  transferSelectRow: { flexDirection: 'row', flexWrap: 'wrap' },
  transferSelectTextBlock: { flex: 1, minWidth: 0 },
  transferSelectValue: { color: '#FFFFFF', fontWeight: '900' },
  transferStatusStack: { width: 132 },
  transferWindowBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
  },
  transferWindowBadgeText: { fontWeight: '900', textTransform: 'uppercase' },
  transferWorkspace: { flex: 1, flexDirection: 'row', minHeight: 0 },
  transferWorkspacePanel: {
    backgroundColor: 'rgba(4,20,34,0.9)',
    borderColor: 'rgba(145,185,225,0.32)',
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 0,
    minHeight: 0,
    overflow: 'hidden',
  },
  trophyGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  trophyIconFrame: { alignItems: 'center', backgroundColor: 'rgba(232,243,255,0.08)', borderColor: 'rgba(234,203,118,0.38)', borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  trophyIconImage: { height: '100%', width: '100%' },
  trophyScrollContent: { paddingBottom: 12 },
  trophyTile: { alignItems: 'center', backgroundColor: 'rgba(8,30,50,0.62)', borderColor: 'rgba(145,185,225,0.28)', borderRadius: 8, borderWidth: 1, flexDirection: 'row', flexGrow: 1, gap: 7, minWidth: 150 },
  trophyTileCount: { fontWeight: '900' },
  trophyTileLabel: { color: '#FFFFFF', fontWeight: '900' },
  trophyTileText: { flex: 1, minWidth: 0 },
  sponsorButton: { alignItems: 'center', borderRadius: 7, justifyContent: 'center', marginTop: 4 },
  sponsorButtonText: { fontWeight: '900', textTransform: 'uppercase' },
  sponsorCard: { backgroundColor: 'rgba(8,30,50,0.62)', borderRadius: 8, borderWidth: 1, flex: 1, minWidth: 170 },
  sponsorDescription: { color: '#C9D7E5', fontWeight: '700', minHeight: 20 },
  sponsorGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  sponsorLogo: { alignItems: 'center', borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  sponsorLogoText: { fontWeight: '900' },
  sponsorName: { color: '#FFFFFF', fontWeight: '900' },
  sponsorNumbers: { marginTop: 2 },
  sponsorTitleBlock: { flex: 1, minWidth: 0 },
  sponsorTopRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  sponsorType: { fontWeight: '900', textTransform: 'uppercase' },
  sonatrakDiamond: { borderRadius: 2, transform: [{ rotate: '45deg' }] },
  sonatrakMark: { alignItems: 'center', gap: 1 },
});
