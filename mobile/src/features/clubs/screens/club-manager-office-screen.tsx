import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import {
  ArrowLeft,
  BarChart3,
  BriefcaseBusiness,
  ChevronRight,
  CircleDollarSign,
  Handshake,
  Mail,
  Medal,
  PencilLine,
  ShieldCheck,
  Sparkles,
  Trophy,
  UsersRound,
  type LucideIcon,
} from 'lucide-react-native';
import { ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMyClubFinance } from '@/features/finances/api/finances-api';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');

type OfficeModuleId =
  | 'mail'
  | 'finance'
  | 'transfers'
  | 'contracts'
  | 'customize'
  | 'trophies'
  | 'achievements'
  | 'statistics';

type OfficeModule = {
  accent: string;
  description: string;
  icon: LucideIcon;
  id: OfficeModuleId;
  meta: string;
  route: Href;
  title: string;
};

const officeModules: OfficeModule[] = [
  {
    accent: '#63D6FF',
    description: 'Messages de ligue, joueurs, staff et événements club.',
    icon: Mail,
    id: 'mail',
    meta: '3 prioritaires',
    route: '/club/manager-office/mail' as Href,
    title: 'Boîte mail',
  },
  {
    accent: '#99E600',
    description: 'Budget, salaires, sponsors, billetterie et charges.',
    icon: CircleDollarSign,
    id: 'finance',
    meta: 'Solde club',
    route: '/club/manager-office/finance' as Href,
    title: 'Finance',
  },
  {
    accent: '#F9C840',
    description: 'Cibles, suivi recruteurs et opportunités du marché.',
    icon: UsersRound,
    id: 'transfers',
    meta: 'Marché',
    route: '/club/manager-office/transfers' as Href,
    title: 'Transfert et recrutement',
  },
  {
    accent: '#FF9F6E',
    description: 'Offres reçues, offres envoyées, contrats courts et historique.',
    icon: Handshake,
    id: 'contracts',
    meta: 'Dossiers',
    route: '/club/manager-office/contracts' as Href,
    title: 'Négociation contrat',
  },
  {
    accent: '#D7FF73',
    description: 'Nom, stade, ultras, logo et maillots.',
    icon: PencilLine,
    id: 'customize',
    meta: 'Identité',
    route: '/club/customize' as Href,
    title: 'Personnaliser club',
  },
  {
    accent: '#EACB76',
    description: 'Palmarès du club et coupes remportées.',
    icon: Trophy,
    id: 'trophies',
    meta: 'Palmarès',
    route: '/club/manager-office/trophies' as Href,
    title: 'Trophées',
  },
  {
    accent: '#B7A4FF',
    description: 'Défis terminés, jalons et objectifs validés.',
    icon: Medal,
    id: 'achievements',
    meta: 'Progression',
    route: '/club/manager-office/achievements' as Href,
    title: 'Réalisations',
  },
  {
    accent: '#78F0D6',
    description: 'Performances, forme, finances et évolution saison.',
    icon: BarChart3,
    id: 'statistics',
    meta: 'Analyse',
    route: '/club/manager-office/statistics' as Href,
    title: 'Statistiques',
  },
];

export function ClubManagerOfficeScreen() {
  const scale = useGameScale();
  const clubQuery = useQuery({
    queryFn: getMyClub,
    queryKey: ['my-club'],
  });
  const financeQuery = useQuery({
    enabled: Boolean(clubQuery.data?.club),
    queryFn: getMyClubFinance,
    queryKey: ['my-club-finance'],
  });
  const club = clubQuery.data?.club ?? null;
  const finance = financeQuery.data?.finance;
  const budgetMinor = finance?.accounting.budgetMinor ?? club?.economySummary?.budgetMinor ?? club?.budgetMinor ?? 0;
  const projectedNetMinor = finance?.accounting.projectedNetBeforeSalaryMinor ?? club?.economySummary?.netBalanceMinor ?? 0;
  const horizontalPadding = scale.sx(34);
  const commandGap = scale.s(6);
  const commandCardHeight = Math.max(scale.s(82), Math.min(scale.s(92), Math.floor(scale.height * 0.24)));
  const moduleRows = [officeModules.slice(0, 4), officeModules.slice(4, 8)];

  const selectModule = (module: OfficeModule) => {
    router.push(module.route);
  };

  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={['top','left','right']} style={[styles.screen, { paddingBottom: 0 }]} testID="manager-office-safe-area">
        <View style={[styles.content, { gap: scale.s(6), paddingHorizontal: horizontalPadding, paddingTop: scale.sy(6) }]}>
          <Header clubName={club?.name ?? 'Mon club'} scale={scale} />

          <View style={[styles.summaryBar, { gap: scale.s(6), minHeight: scale.s(46), padding: scale.s(6) }]}>
            <SummaryTile
              icon={ShieldCheck}
              label="Club"
              scale={scale}
              tone="#99E600"
              value={club?.name ?? 'Chargement'}
            />
            <SummaryDivider />
            <SummaryTile
              icon={BriefcaseBusiness}
              label="Championnat"
              scale={scale}
              tone="#63D6FF"
              value={club?.divisionName ?? (club?.wilaya ? `Ligue Wilaya ${club.wilaya}` : 'A confirmer')}
            />
            <SummaryDivider />
            <SummaryTile
              icon={CircleDollarSign}
              label="Budget"
              scale={scale}
              tone="#99E600"
              value={formatCompactMoney(budgetMinor, 1)}
            />
            <SummaryDivider />
            <SummaryTile
              icon={Sparkles}
              label="Résultat prévu"
              scale={scale}
              tone={projectedNetMinor >= 0 ? '#99E600' : '#FF9F6E'}
              value={formatSignedMoney(projectedNetMinor)}
            />
          </View>

          <View style={styles.officeGrid}>
            <View style={[styles.commandPanel, { gap: commandGap }]} testID="manager-office-command-panel">
              <View style={styles.sectionTitleRow}>
                <AppText style={[styles.sectionTitle, { fontSize: scale.fs(12), lineHeight: scale.fs(15) }]}>
                  Choisir un bureau
                </AppText>
                <AppText style={[styles.sectionMeta, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>
                  Ouverture directe
                </AppText>
              </View>
              <View testID="manager-office-command-grid" style={[styles.commandGrid, { gap: commandGap }]}>
                {moduleRows.map((row, rowIndex) => (
                  <View key={`manager-office-row-${rowIndex}`} testID={`manager-office-command-row-${rowIndex}`} style={[styles.commandRow, { gap: commandGap }]}>
                    {row.map((module) => (
                      <OfficeCommandCard
                        cardHeight={commandCardHeight}
                        key={module.id}
                        module={module}
                        onPress={() => selectModule(module)}
                        scale={scale}
                      />
                    ))}
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function Header({ clubName, scale }: { clubName: string; scale: GameScale }) {
  return (
    <View style={[styles.header, { minHeight: scale.s(36) }]}>
      <Pressable
        accessibilityLabel="Retour au club"
        accessibilityRole="button"
        onPress={() => router.back()}
        style={({ pressed }) => [
          styles.backButton,
          { height: scale.s(30), width: scale.s(30) },
          pressed && styles.pressedSoft,
        ]}>
        <ArrowLeft color="#EAF3FF" size={scale.s(15)} strokeWidth={2.8} />
      </Pressable>
      <View style={styles.headerText}>
        <AppText style={[styles.eyebrow, { fontSize: scale.fs(8), lineHeight: scale.fs(10) }]}>Direction</AppText>
        <AppText numberOfLines={1} style={[styles.title, { fontSize: scale.fs(19), lineHeight: scale.fs(22) }]}>
          Bureau de manager
        </AppText>
      </View>
      <View style={[styles.clubBadge, { paddingHorizontal: scale.s(9), paddingVertical: scale.s(4) }]}>
        <AppText numberOfLines={1} style={[styles.clubBadgeText, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
          {clubName}
        </AppText>
      </View>
    </View>
  );
}

function SummaryTile({
  icon: Icon,
  label,
  scale,
  tone,
  value,
}: {
  icon: LucideIcon;
  label: string;
  scale: GameScale;
  tone: string;
  value: string;
}) {
  return (
    <View style={[styles.summaryTile, { gap: scale.s(5) }]}>
      <View style={[styles.summaryIcon, { height: scale.s(25), width: scale.s(25) }]}>
        <Icon color={tone} size={scale.s(13)} strokeWidth={2.6} />
      </View>
      <View style={styles.summaryText}>
        <AppText numberOfLines={1} style={[styles.summaryLabel, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          {label}
        </AppText>
        <AppText numberOfLines={1} style={[styles.summaryValue, { color: tone, fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

function SummaryDivider() {
  return <View style={styles.summaryDivider} />;
}

function OfficeCommandCard({
  cardHeight,
  module,
  onPress,
  scale,
}: {
  cardHeight: number;
  module: OfficeModule;
  onPress: () => void;
  scale: GameScale;
}) {
  const Icon = module.icon;

  return (
    <Pressable
      accessibilityLabel={module.title}
      accessibilityHint={`Ouvre ${module.title}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.commandCard,
        { borderColor: 'rgba(145,185,225,0.28)', height: cardHeight, padding: scale.s(6) },
        pressed && styles.pressedSoft,
      ]}>
      <View style={styles.commandHeader}>
        <View style={[styles.commandIcon, { borderColor: module.accent, height: scale.s(24), width: scale.s(24) }]}>
          <Icon color={module.accent} size={scale.s(13)} strokeWidth={2.8} />
        </View>
        <View style={[styles.commandMetaBadge, { borderColor: module.accent }]}>
          <AppText numberOfLines={1} style={[styles.commandMetaText, { color: module.accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
            {module.meta}
          </AppText>
        </View>
      </View>
      <AppText numberOfLines={1} style={[styles.commandTitle, { fontSize: scale.fs(9), lineHeight: scale.fs(11) }]}>
        {module.title}
      </AppText>
      <AppText numberOfLines={1} style={[styles.commandDescription, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
        {module.description}
      </AppText>
      <View style={styles.commandOpenRow}>
        <AppText style={[styles.commandOpenText, { color: module.accent, fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
          Ouvrir
        </AppText>
        <ChevronRight color={module.accent} size={scale.s(12)} strokeWidth={3} />
      </View>
    </Pressable>
  );
}

function formatSignedMoney(value: number) {
  const prefix = value >= 0 ? '+' : '';
  return `${prefix}${formatCompactMoney(value, 1)}`;
}

function formatCompactMoney(value: number, decimals: 1 | 2) {
  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  if (absolute >= 1_000_000) {
    const millions = absolute / 1_000_000;
    const formatted = millions.toFixed(decimals).replace(/,?0+$/, '').replace('.', ',');
    return `${sign}${formatted} M DZD`;
  }

  return `${sign}${Math.round(absolute).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD`;
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,8,18,0.36)' },
  background: { flex: 1 },
  backButton: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.74)', borderColor: 'rgba(220,235,255,0.45)', borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  clubBadge: { backgroundColor: 'rgba(4,20,34,0.86)', borderColor: 'rgba(153,230,0,0.42)', borderRadius: 999, borderWidth: 1, maxWidth: 180 },
  clubBadgeText: { color: '#99E600', fontWeight: '900' },
  commandCard: { backgroundColor: 'rgba(4,20,34,0.9)', borderRadius: 8, borderWidth: 1, flex: 1, gap: 5, justifyContent: 'space-between', minWidth: 0 },
  commandCardSelected: { backgroundColor: 'rgba(7,31,44,0.96)' },
  commandDescription: { color: '#AFC0D0', fontWeight: '700' },
  commandGrid: { alignSelf: 'stretch' },
  commandHeader: { alignItems: 'center', flexDirection: 'row', gap: 5, justifyContent: 'space-between' },
  commandIcon: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.72)', borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  commandMetaBadge: { backgroundColor: 'rgba(3,18,30,0.72)', borderRadius: 999, borderWidth: 1, maxWidth: 76, paddingHorizontal: 6, paddingVertical: 2 },
  commandMetaText: { fontWeight: '900' },
  commandOpenRow: { alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: 2 },
  commandOpenText: { fontWeight: '900', textTransform: 'uppercase' },
  commandPanel: { alignSelf: 'stretch', flex: 1, justifyContent: 'flex-start', minHeight: 0 },
  commandRow: { alignSelf: 'stretch', flexDirection: 'row' },
  commandTitle: { color: '#FFFFFF', fontWeight: '900' },
  content: { flex: 1, width: '100%' },
  eyebrow: { color: '#99E600', fontWeight: '900', textTransform: 'uppercase' },
  factLabel: { color: '#AFC0D0', fontWeight: '800', textTransform: 'uppercase' },
  factRow: { backgroundColor: 'rgba(3,18,30,0.68)', borderRadius: 7, borderWidth: 1, gap: 3 },
  factValue: { fontWeight: '900' },
  focusDescription: { color: '#C8D3DF', fontWeight: '700' },
  focusEyebrow: { fontWeight: '900', textTransform: 'uppercase' },
  focusFacts: { paddingBottom: 2 },
  focusHeader: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  focusIcon: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.72)', borderRadius: 10, borderWidth: 1, justifyContent: 'center' },
  focusPanel: { backgroundColor: 'rgba(4,20,34,0.9)', borderColor: 'rgba(145,185,225,0.36)', borderRadius: 8, borderWidth: 1, flex: 0.72, minWidth: 0 },
  focusScroll: { minHeight: 0 },
  focusText: { flex: 1, minWidth: 0 },
  focusTitle: { color: '#FFFFFF', fontWeight: '900' },
  header: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  headerText: { flex: 1, minWidth: 0 },
  officeGrid: { flex: 1, flexDirection: 'row', minHeight: 0 },
  pressedSoft: { opacity: 0.72 },
  screen: { flex: 1, overflow: 'hidden' },
  sectionMeta: { color: '#AFC0D0', fontWeight: '800' },
  sectionTitle: { color: '#FFFFFF', fontWeight: '900' },
  sectionTitleRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  summaryBar: { alignItems: 'center', backgroundColor: 'rgba(4,20,34,0.92)', borderColor: 'rgba(190,205,215,0.52)', borderRadius: 8, borderWidth: 1, flexDirection: 'row', flexShrink: 0 },
  summaryDivider: { alignSelf: 'stretch', backgroundColor: 'rgba(145,185,225,0.24)', width: 1 },
  summaryIcon: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.72)', borderColor: 'rgba(145,185,225,0.28)', borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  summaryLabel: { color: '#AFC0D0', fontWeight: '800', textTransform: 'uppercase' },
  summaryText: { flex: 1, minWidth: 0 },
  summaryTile: { alignItems: 'center', flex: 1, flexDirection: 'row', minWidth: 0 },
  summaryValue: { fontWeight: '900' },
  title: { color: '#FFFFFF', fontWeight: '900' },
});
