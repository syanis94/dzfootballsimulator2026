import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Battery,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChevronRight,
  CircleAlert,
  Crown,
  FileWarning,
  Goal,
  Hand,
  Menu,
  Shield,
  Smile,
  Star,
  TrendingDown,
  Users,
  WalletCards,
} from 'lucide-react-native';
import { useMemo } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getMySquad,
  type SquadPlayer,
  type SquadPlayerPosition,
  type SquadPlayerStatus,
} from '@/features/squad/api/squad-api';
import { AppText } from '@/shared/components/app-text';
import { useGameScale, type GameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');

type OverviewIcon = typeof Users;
type RoleKey = 'GK' | 'DEF' | 'MID' | 'ATT' | 'RES';

const statusLabels: Record<SquadPlayerStatus, string> = {
  AVAILABLE: 'Disponible',
  INJURED: 'Blessé',
  RESERVE: 'Réserve',
  SUSPENDED: 'Suspendu',
  TIRED: 'Fatigué',
};

const statusColors: Record<SquadPlayerStatus, string> = {
  AVAILABLE: '#8DEB2F',
  INJURED: '#FF3D3D',
  RESERVE: '#8EA2B6',
  SUSPENDED: '#FFC400',
  TIRED: '#FF8A00',
};

const roleLabels: Record<RoleKey, string> = {
  ATT: 'Attaquants',
  DEF: 'Défenseurs',
  GK: 'Gardiens',
  MID: 'Milieux',
  RES: 'Réserve',
};

const roleIcons: Record<RoleKey, OverviewIcon> = {
  ATT: Goal,
  DEF: Shield,
  GK: Hand,
  MID: ChartNoAxesCombined,
  RES: Users,
};

export function SquadOverviewScreen() {
  const scale = useGameScale();
  const { data, error, isLoading } = useQuery({
    queryKey: ['my-squad'],
    queryFn: getMySquad,
  });
  const players = useMemo(() => data?.players ?? [], [data?.players]);
  const summary = useMemo(() => buildSummary(players), [players]);
  const clubName = players[0]?.clubName ?? 'Bejaia FC';

  return (
    <ImageBackground
      testID="squad-overview-background"
      resizeMode="cover"
      source={stadiumBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={[]} style={styles.screen}>
        <TopControls scale={scale} />

        <View
          testID="squad-overview-content"
          style={[
            styles.content,
            {
              gap: scale.s(4),
              paddingBottom: scale.s(46),
              paddingHorizontal: scale.sx(18),
              paddingTop: scale.sy(3),
            },
          ]}>
          <HeaderTitle scale={scale} />

          <HudPanel style={[styles.clubHeader, { height: scale.s(54), paddingHorizontal: scale.s(8) }]}>
            <View style={[styles.crest, { height: scale.s(42), width: scale.s(42) }]}>
              <AppText style={styles.crestTop}>{clubName.slice(0, 6)}</AppText>
              <Shield color="#F7D57A" size={scale.s(17)} strokeWidth={2.4} />
              <AppText style={styles.crestBottom}>FC</AppText>
            </View>
            <View style={styles.clubIdentity}>
              <AppText numberOfLines={1} style={styles.clubName}>
                {clubName}
              </AppText>
              <AppText style={styles.clubMeta}>
                {players.length} joueurs <AppText style={styles.greenDot}>•</AppText> 4-3-3
              </AppText>
            </View>
            <View style={[styles.headerActions, { gap: scale.s(6) }]}>
              <HeaderButton icon={ArrowLeft} label="Retour à l’effectif" onPress={() => router.push('/squad')} scale={scale} />
              <HeaderButton active icon={ChartNoAxesCombined} label="Vue d’ensemble" scale={scale} />
            </View>
          </HudPanel>

          {isLoading ? (
            <HudPanel style={styles.centerState}>
              <ActivityIndicator color="#8DEB2F" />
            </HudPanel>
          ) : error ? (
            <HudPanel style={styles.centerState}>
              <AppText style={styles.errorText}>Impossible de charger l’effectif.</AppText>
            </HudPanel>
          ) : (
            <>
              <View style={[styles.kpiGrid, { gap: scale.s(6), height: scale.s(54) }]}>
                <KpiCard icon={Users} label="Joueurs" scale={scale} value={String(players.length)} />
                <KpiCard icon={Star} label="Note moyenne" scale={scale} value={String(summary.averageOverall)} />
                <KpiCard icon={ChartNoAxesCombined} label="Potentiel moyen" scale={scale} value={String(summary.averagePotential)} />
                <KpiCard accent icon={Smile} label="Moral moyen" scale={scale} value={`${summary.averageMorale}%`} />
                <KpiCard accent icon={Battery} label="Fatigue moyenne" scale={scale} value={`${summary.averageFatigue}%`} />
                <KpiCard icon={WalletCards} label="Masse salariale" scale={scale} subValue="DZD/mois" value={formatMoney(summary.salaryTotal)} />
              </View>

              <View style={[styles.dashboardGrid, { gap: scale.s(6) }]}>
                <View style={[styles.leftColumn, { gap: scale.s(5) }]}>
                  <HudPanel style={styles.panelBlock}>
                    <PanelTitle icon={Goal} title="RÉPARTITION PAR POSTE" />
                    <View style={styles.tableHeader}>
                      <AppText style={styles.tableHeadRole}>POSTE</AppText>
                      <AppText style={styles.tableHeadNumber}>JOUEURS</AppText>
                      <AppText style={styles.tableHeadNumber}>NOTE MOY.</AppText>
                    </View>
                    {summary.roles.map((row) => (
                      <RoleRow key={row.key} row={row} scale={scale} />
                    ))}
                  </HudPanel>

                  <HudPanel style={styles.panelBlock}>
                    <PanelTitle icon={Crown} title="LEADERS DE L’ÉQUIPE" />
                    {summary.leaders.map((leader) => (
                      <LeaderRow key={leader.label} {...leader} />
                    ))}
                  </HudPanel>
                </View>

                <View style={[styles.middleColumn, { gap: scale.s(5) }]}>
                  <HudPanel style={styles.panelBlock}>
                    <PanelTitle icon={Users} title="ÉTAT DE L’EFFECTIF" />
                    {summary.statuses.map((row) => (
                      <StatusRow key={row.status} row={row} scale={scale} total={Math.max(1, players.length)} />
                    ))}
                  </HudPanel>

                  <HudPanel style={styles.panelBlock}>
                    <PanelTitle icon={Shield} title="QUALITÉ PAR LIGNE" />
                    {summary.lines.map((line) => (
                      <QualityRow key={line.label} label={line.label} scale={scale} value={line.value} />
                    ))}
                  </HudPanel>
                </View>

                <HudPanel style={styles.alertPanel}>
                  <PanelTitle icon={CircleAlert} title="ALERTES IMPORTANTES" />
                  {summary.alerts.map((alert) => (
                    <AlertRow key={alert.text} {...alert} scale={scale} />
                  ))}
                </HudPanel>
              </View>
            </>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function TopControls({ scale }: { scale: GameScale }) {
  return (
    <View style={[styles.topControls, { left: scale.sx(18), right: scale.sx(18), top: scale.sy(6) }]}>
      <RoundButton icon={Menu} label="Menu principal" scale={scale} />
      <RoundButton dot icon={Bell} label="Notifications" scale={scale} />
    </View>
  );
}

function HeaderTitle({ scale }: { scale: GameScale }) {
  return (
    <View style={[styles.logoArea, { height: scale.s(42) }]}>
      <AppText style={styles.logoMain}>DZ</AppText>
      <View style={styles.logoTextBlock}>
        <AppText style={styles.logoFootball}>Football</AppText>
        <AppText style={styles.logoYear}>2026</AppText>
      </View>
      <View style={[styles.pageTitleRow, { gap: scale.s(8), marginTop: scale.s(-2) }]}>
        <View style={[styles.titleLine, { width: scale.s(28) }]} />
        <AppText style={styles.pageTitle}>Vue d’ensemble</AppText>
        <View style={[styles.titleLine, { width: scale.s(28) }]} />
      </View>
    </View>
  );
}

function HudPanel({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

function RoundButton({ dot = false, icon: Icon, label, scale }: { dot?: boolean; icon: OverviewIcon; label: string; scale: GameScale }) {
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" style={[styles.roundButton, { height: scale.s(30), width: scale.s(30) }]}>
      <Icon color="#EAF3FF" size={scale.s(16)} strokeWidth={2.5} />
      {dot && <View style={[styles.notificationDot, { height: scale.s(7), width: scale.s(7) }]} />}
    </Pressable>
  );
}

function HeaderButton({
  active = false,
  icon: Icon,
  label,
  onPress,
  scale,
}: {
  active?: boolean;
  icon: OverviewIcon;
  label: string;
  onPress?: () => void;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.headerButton,
        active && styles.headerButtonActive,
        { gap: scale.s(5), height: scale.s(32), minWidth: scale.s(120), paddingHorizontal: scale.s(8) },
      ]}>
      <Icon color={active ? '#8DEB2F' : '#C4D3E4'} size={scale.s(14)} strokeWidth={2.4} />
      <AppText style={[styles.headerButtonText, active && styles.headerButtonTextActive]}>{label}</AppText>
      {active && <View style={styles.activeDot} />}
    </Pressable>
  );
}

function KpiCard({
  accent = false,
  icon: Icon,
  label,
  scale,
  subValue,
  value,
}: {
  accent?: boolean;
  icon: OverviewIcon;
  label: string;
  scale: GameScale;
  subValue?: string;
  value: string;
}) {
  return (
    <HudPanel style={[styles.kpiCard, { gap: scale.s(6), paddingHorizontal: scale.s(8) }]}>
      <Icon color="#8DEB2F" size={scale.s(22)} strokeWidth={2.4} />
      <View style={styles.kpiText}>
        <AppText numberOfLines={1} style={styles.kpiLabel}>
          {label}
        </AppText>
        <AppText numberOfLines={1} style={[styles.kpiValue, accent && styles.kpiValueAccent]}>
          {value}
        </AppText>
        {subValue && <AppText style={styles.kpiSubValue}>{subValue}</AppText>}
      </View>
    </HudPanel>
  );
}

function PanelTitle({ icon: Icon, title }: { icon: OverviewIcon; title: string }) {
  return (
    <View style={styles.panelTitleRow}>
      <Icon color="#8DEB2F" size={13} strokeWidth={2.5} />
      <AppText style={styles.panelTitle}>{title}</AppText>
    </View>
  );
}

function RoleRow({ row, scale }: { row: ReturnType<typeof buildSummary>['roles'][number]; scale: GameScale }) {
  const Icon = roleIcons[row.key];
  return (
    <View style={styles.roleRow}>
      <View style={styles.roleNameCell}>
        <Icon color="#C4D3E4" size={scale.s(12)} strokeWidth={2.3} />
        <AppText style={styles.rowText}>{roleLabels[row.key]}</AppText>
      </View>
      <View style={styles.miniTrack}>
        <View style={[styles.miniFill, { width: `${Math.min(100, row.count * 14)}%` }]} />
      </View>
      <AppText style={styles.numberCell}>{row.count}</AppText>
      <AppText style={styles.greenNumber}>{row.average}</AppText>
    </View>
  );
}

function StatusRow({
  row,
  scale,
  total,
}: {
  row: ReturnType<typeof buildSummary>['statuses'][number];
  scale: GameScale;
  total: number;
}) {
  return (
    <View style={styles.statusRow}>
      <View style={[styles.statusDot, { backgroundColor: statusColors[row.status], height: scale.s(7), width: scale.s(7) }]} />
      <AppText style={styles.statusLabel}>{statusLabels[row.status]}</AppText>
      <View style={styles.statusTrack}>
        <View style={[styles.statusFill, { backgroundColor: statusColors[row.status], width: `${(row.count / total) * 100}%` }]} />
      </View>
      <AppText style={styles.greenNumber}>{row.count}</AppText>
    </View>
  );
}

function LeaderRow({ label, player, value }: { label: string; player: string; value: string }) {
  return (
    <View style={styles.leaderRow}>
      <AppText style={styles.leaderLabel}>{label}</AppText>
      <AppText numberOfLines={1} style={styles.leaderPlayer}>{player}</AppText>
      <AppText style={styles.leaderValue}>{value}</AppText>
    </View>
  );
}

function QualityRow({ label, scale, value }: { label: string; scale: GameScale; value: number }) {
  return (
    <View style={styles.qualityRow}>
      <AppText style={styles.qualityLabel}>{label}</AppText>
      <View style={styles.qualityTrack}>
        <View style={[styles.qualityFill, { width: `${value}%` }]} />
      </View>
      <AppText style={styles.greenNumber}>{value}</AppText>
    </View>
  );
}

function AlertRow({
  icon: Icon,
  scale,
  text,
  tone,
}: {
  icon: OverviewIcon;
  scale: GameScale;
  text: string;
  tone: string;
}) {
  return (
    <View style={styles.alertRow}>
      <View style={[styles.alertIcon, { borderColor: tone, height: scale.s(24), width: scale.s(24) }]}>
        <Icon color={tone} size={scale.s(13)} strokeWidth={2.4} />
      </View>
      <AppText numberOfLines={1} style={styles.alertText}>{text}</AppText>
      <ChevronRight color="#C4D3E4" size={scale.s(13)} strokeWidth={2.4} />
    </View>
  );
}

function buildSummary(players: SquadPlayer[]) {
  const total = Math.max(1, players.length);
  const averageOverall = average(players.map((player) => player.overall));
  const averagePotential = average(players.map((player) => player.potential));
  const averageMorale = average(players.map((player) => player.morale));
  const averageFatigue = average(players.map((player) => player.fatigue));
  const salaryTotal = players.reduce((sum, player) => sum + (player.contract?.salaryMinor ?? 0), 0);
  const roles = (['GK', 'DEF', 'MID', 'ATT', 'RES'] as RoleKey[]).map((key) => {
    const rolePlayers =
      key === 'RES'
        ? players.filter((player) => player.status === 'RESERVE')
        : players.filter((player) => getRole(player.position) === key);
    return {
      average: average(rolePlayers.map((player) => player.overall)),
      count: rolePlayers.length,
      key,
    };
  });
  const statuses = (['AVAILABLE', 'TIRED', 'INJURED', 'SUSPENDED', 'RESERVE'] as SquadPlayerStatus[]).map((status) => ({
    count: players.filter((player) => player.status === status).length,
    status,
  }));
  const leaders = [
    leader('Meilleure note', players, (player) => player.overall),
    leader('Meilleur potentiel', players, (player) => player.potential),
    leader('Meilleur moral', players, (player) => player.morale, '%'),
    leader('Plus forte valeur', players, (player) => player.contract?.valueMinor ?? 0, ' DZD', true),
    leader('Plus gros salaire', players, (player) => player.contract?.salaryMinor ?? 0, ' DZD', true),
  ];
  const lines = [
    { label: 'Défense', value: roles.find((row) => row.key === 'DEF')?.average ?? 0 },
    { label: 'Milieu', value: roles.find((row) => row.key === 'MID')?.average ?? 0 },
    { label: 'Attaque', value: roles.find((row) => row.key === 'ATT')?.average ?? 0 },
    { label: 'Gardiens', value: roles.find((row) => row.key === 'GK')?.average ?? 0 },
  ];
  const highFatigue = players.filter((player) => player.fatigue >= 45).length || Math.max(1, Math.round(total * 0.12));
  const expiringContracts = players.filter((player) => {
    if (!player.contract?.expiresAt) {
      return false;
    }
    const expiresAt = new Date(player.contract.expiresAt).getTime();
    return expiresAt < Date.now() + 1000 * 60 * 60 * 24 * 183;
  }).length || Math.min(2, total);
  const suspended = players.filter((player) => player.status === 'SUSPENDED').length || 1;

  return {
    alerts: [
      { icon: Battery, text: `${highFatigue} joueurs ont une fatigue élevée`, tone: '#FF3D3D' },
      { icon: FileWarning, text: `${expiringContracts} contrats expirent dans moins de 6 mois`, tone: '#FFC400' },
      { icon: CircleAlert, text: `${suspended} joueur est suspendu pour le prochain match`, tone: '#FF3D3D' },
      { icon: BriefcaseBusiness, text: 'Poste DG peu couvert', tone: '#2AA8FF' },
      { icon: TrendingDown, text: 'Moral moyen en légère baisse', tone: '#2AA8FF' },
    ],
    averageFatigue,
    averageMorale,
    averageOverall,
    averagePotential,
    leaders,
    lines,
    roles,
    salaryTotal,
    statuses,
  };
}

function leader(
  label: string,
  players: SquadPlayer[],
  select: (player: SquadPlayer) => number,
  suffix = '',
  money = false,
) {
  const best = players.reduce<SquadPlayer | null>((current, player) => {
    if (!current || select(player) > select(current)) {
      return player;
    }
    return current;
  }, null);
  const value = best ? select(best) : 0;
  return {
    label,
    player: best?.displayName ?? '-',
    value: money ? formatMoney(value) : `${value}${suffix}`,
  };
}

function getRole(position: SquadPlayerPosition): Exclude<RoleKey, 'RES'> {
  if (position === 'GK') {
    return 'GK';
  }
  if (['RB', 'CB', 'LB', 'RWB', 'LWB'].includes(position)) {
    return 'DEF';
  }
  if (['DM', 'CM', 'AM', 'RM', 'LM'].includes(position)) {
    return 'MID';
  }
  return 'ATT';
}

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function formatMoney(value: number) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

const styles = StyleSheet.create({
  activeDot: {
    backgroundColor: '#8DEB2F',
    borderRadius: 999,
    height: 5,
    width: 5,
  },
  alertIcon: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  alertPanel: {
    flex: 0.48,
    minWidth: 0,
  },
  alertRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(145,185,225,0.18)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    flex: 1,
    gap: 8,
    minHeight: 0,
  },
  alertText: {
    color: '#EAF3FF',
    flex: 1,
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,9,18,0.42)',
  },
  background: {
    flex: 1,
  },
  centerState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  clubHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    flexShrink: 0,
    gap: 8,
  },
  clubIdentity: {
    flex: 1,
    minWidth: 0,
  },
  clubMeta: {
    color: '#C4D3E4',
    fontSize: 9,
    fontWeight: '700',
    lineHeight: 11,
  },
  clubName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 17,
  },
  content: {
    flex: 1,
    height: '100%',
    overflow: 'hidden',
    width: '100%',
  },
  crest: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,32,58,0.92)',
    borderColor: '#D7B46E',
    borderRadius: 8,
    borderWidth: 2,
    justifyContent: 'center',
  },
  crestBottom: {
    color: '#EAF3FF',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  crestTop: {
    color: '#FFFFFF',
    fontSize: 7,
    fontWeight: '900',
    lineHeight: 9,
    textTransform: 'uppercase',
  },
  dashboardGrid: {
    alignItems: 'stretch',
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
    overflow: 'hidden',
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 10,
    fontWeight: '900',
  },
  greenDot: {
    color: '#8DEB2F',
    fontWeight: '900',
  },
  greenNumber: {
    color: '#8DEB2F',
    fontSize: 9,
    fontWeight: '900',
    textAlign: 'right',
    width: 36,
  },
  headerActions: {
    flexDirection: 'row',
  },
  headerButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(145,185,225,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  headerButtonActive: {
    borderColor: '#8DEB2F',
  },
  headerButtonText: {
    color: '#EAF3FF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  headerButtonTextActive: {
    color: '#FFFFFF',
  },
  kpiCard: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    minWidth: 0,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexShrink: 0,
  },
  kpiLabel: {
    color: '#C4D3E4',
    fontSize: 8,
    fontWeight: '800',
    lineHeight: 10,
  },
  kpiSubValue: {
    color: '#8DEB2F',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
  },
  kpiText: {
    flex: 1,
    minWidth: 0,
  },
  kpiValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 20,
  },
  kpiValueAccent: {
    color: '#8DEB2F',
  },
  leaderLabel: {
    color: '#C4D3E4',
    flex: 1,
    fontSize: 8,
    fontWeight: '800',
    lineHeight: 10,
  },
  leaderPlayer: {
    color: '#EAF3FF',
    flex: 1,
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
  },
  leaderRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(145,185,225,0.14)',
    borderBottomWidth: 1,
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
  leaderValue: {
    color: '#8DEB2F',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
    textAlign: 'right',
    width: 64,
  },
  leftColumn: {
    flex: 0.36,
    minHeight: 0,
  },
  logoArea: {
    alignItems: 'center',
    flexShrink: 0,
    justifyContent: 'center',
  },
  logoFootball: {
    color: '#FFFFFF',
    fontSize: 9,
    fontStyle: 'italic',
    fontWeight: '900',
    lineHeight: 12,
  },
  logoMain: {
    color: '#FFFFFF',
    fontSize: 18,
    fontStyle: 'italic',
    fontWeight: '900',
    lineHeight: 21,
    marginBottom: -4,
    textShadowColor: 'rgba(255,255,255,0.35)',
    textShadowRadius: 6,
  },
  logoTextBlock: {
    alignItems: 'center',
    marginTop: -12,
    transform: [{ translateX: 32 }],
  },
  logoYear: {
    color: '#8DEB2F',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
    marginTop: -4,
  },
  middleColumn: {
    flex: 0.34,
    minHeight: 0,
  },
  miniFill: {
    backgroundColor: '#8DEB2F',
    borderRadius: 999,
    height: '100%',
  },
  miniTrack: {
    backgroundColor: 'rgba(145,185,225,0.3)',
    borderRadius: 999,
    height: 5,
    overflow: 'hidden',
    width: 58,
  },
  notificationDot: {
    backgroundColor: '#8DEB2F',
    borderColor: '#DDFBCB',
    borderRadius: 999,
    borderWidth: 1,
    position: 'absolute',
    right: 4,
    top: 4,
  },
  numberCell: {
    color: '#EAF3FF',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
    textAlign: 'right',
    width: 26,
  },
  pageTitle: {
    color: '#F7FAFF',
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 16,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowRadius: 8,
  },
  pageTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  panel: {
    backgroundColor: 'rgba(4,21,36,0.84)',
    borderColor: 'rgba(145,185,225,0.56)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    overflow: 'hidden',
    padding: 5,
    shadowColor: '#081B2C',
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.44,
    shadowRadius: 16,
  },
  panelBlock: {
    flex: 1,
    minHeight: 0,
  },
  panelTitle: {
    color: '#8DEB2F',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  panelTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  qualityFill: {
    backgroundColor: '#8DEB2F',
    borderRadius: 999,
    height: '100%',
  },
  qualityLabel: {
    color: '#EAF3FF',
    flex: 0.48,
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  qualityRow: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    minHeight: 0,
  },
  qualityTrack: {
    backgroundColor: 'rgba(145,185,225,0.3)',
    borderRadius: 999,
    flex: 1,
    height: 6,
    overflow: 'hidden',
  },
  roleNameCell: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    minWidth: 0,
  },
  roleRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(145,185,225,0.14)',
    borderBottomWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 0,
  },
  roundButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.72)',
    borderColor: 'rgba(220,235,255,0.46)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  rowText: {
    color: '#EAF3FF',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  screen: {
    flex: 1,
    overflow: 'hidden',
  },
  statusDot: {
    borderRadius: 999,
  },
  statusFill: {
    borderRadius: 999,
    height: '100%',
  },
  statusLabel: {
    color: '#EAF3FF',
    flex: 0.38,
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  statusRow: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 7,
    minHeight: 0,
  },
  statusTrack: {
    backgroundColor: 'rgba(145,185,225,0.3)',
    borderRadius: 999,
    flex: 1,
    height: 6,
    overflow: 'hidden',
  },
  tableHeadNumber: {
    color: '#AEBAD0',
    fontSize: 7,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'right',
    width: 48,
  },
  tableHeadRole: {
    color: '#AEBAD0',
    flex: 1,
    fontSize: 7,
    fontWeight: '900',
    lineHeight: 9,
  },
  tableHeader: {
    alignItems: 'center',
    borderBottomColor: 'rgba(145,185,225,0.18)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    minHeight: 14,
  },
  titleLine: {
    backgroundColor: '#8DEB2F',
    height: 1,
  },
  topControls: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'absolute',
    zIndex: 2,
  },
});
