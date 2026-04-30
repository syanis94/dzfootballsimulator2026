import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  Activity,
  Bell,
  CalendarDays,
  ChartNoAxesCombined,
  CircleDollarSign,
  CirclePlay,
  Dumbbell,
  Link,
  LogOut,
  Menu,
  Newspaper,
  RefreshCw,
  Shield,
  Target,
  TrendingUp,
  Trophy,
  Users,
  WalletCards,
} from 'lucide-react-native';
import { type PropsWithChildren } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMySeason, type MySeason } from '@/features/competitions/api/competitions-api';
import { getMyTactic, type Tactic } from '@/features/tactics/api/tactics-api';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');

type DashboardIcon = typeof Trophy;

type HudPanelProps = PropsWithChildren<{
  scale: GameScale;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}>;

type ShortcutItem = {
  icon: DashboardIcon;
  route: '/club' | '/match' | '/squad';
  title: string;
};

type ScheduledMatch = MySeason['scheduledMatches'][number];

type CalendarItem =
  | {
      type: 'match';
      dayNumber: number;
      match: ScheduledMatch;
    }
  | {
      type: 'break';
      dayNumber: number;
      id: string;
    };

const shortcuts: ShortcutItem[] = [
  { icon: Users, route: '/squad', title: 'Effectif' },
  { icon: CirclePlay, route: '/match', title: 'Match' },
  { icon: ChartNoAxesCombined, route: '/match', title: 'Tactique' },
  { icon: RefreshCw, route: '/club', title: 'Transferts' },
  { icon: CircleDollarSign, route: '/club', title: 'Finances' },
  { icon: Dumbbell, route: '/club', title: 'Entraînement' },
];

const news = [
  { icon: Trophy, text: 'Le club enchaîne une série positive' },
  { icon: Target, text: 'Mahrez élu joueur du mois' },
  { icon: Newspaper, text: "Deux jeunes prêts à intégrer l'équipe première" },
];

function textStyle(scale: GameScale, size: number, extra?: StyleProp<TextStyle>) {
  return [{ fontSize: scale.fs(size), lineHeight: scale.fs(size + 3) }, extra];
}

function HudPanel({ children, scale, style, testID }: HudPanelProps) {
  return (
    <View
      testID={testID}
      style={[
        styles.panel,
        {
          borderRadius: scale.s(8),
          gap: scale.s(3),
          padding: scale.s(5),
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function buildHomeCalendarItems(matches: ScheduledMatch[]): CalendarItem[] {
  const sortedMatches = matches.slice().sort((left, right) => left.matchday - right.matchday);
  const hasReturnLeg = sortedMatches.some((match) => match.matchday > 13);
  const hasSeasonEnd = sortedMatches.some((match) => match.matchday >= 26);
  const items: CalendarItem[] = [];

  for (const match of sortedMatches) {
    if (match.matchday === 14 && hasReturnLeg) {
      items.push(...createBreakItems(14, 3, 'mid-season'));
    }

    items.push({
      dayNumber: match.matchday <= 13 ? match.matchday : match.matchday + 3,
      match,
      type: 'match',
    });
  }

  if (hasSeasonEnd) {
    items.push(...createBreakItems(30, 10, 'season-end'));
  }

  return items;
}

function createBreakItems(startDay: number, count: number, prefix: string): CalendarItem[] {
  return Array.from({ length: count }, (_, index) => ({
    dayNumber: startDay + index,
    id: `${prefix}-${index + 1}`,
    type: 'break',
  }));
}

function getStartingElevenOverall(tactic: Tactic | undefined): string {
  if (!tactic) {
    return '-';
  }

  const starterOveralls = tactic.slots
    .map((slot) => slot.player?.overall)
    .filter((overall): overall is number => typeof overall === 'number');

  if (starterOveralls.length > 0) {
    const total = starterOveralls.reduce((sum, overall) => sum + overall, 0);
    return String(Math.round(total / starterOveralls.length));
  }

  return String(tactic.club.teamOverall || 0);
}

function createFallbackRankingRows(clubName: string) {
  const clubs = [
    'Alger United',
    'JS Kabylie',
    'CR Belouizdad',
    clubName,
    'ES Setif',
    'MC Alger',
    'USM Alger',
    'CS Constantine',
    'Paradou AC',
    'USM Khenchela',
    'ASO Chlef',
    'NC Magra',
    'MC Oran',
    'US Biskra',
  ];

  return clubs.map((name, index) => ({
    clubName: name,
    isCurrent: name === clubName,
    points: Math.max(12, 52 - index * 3),
    position: index + 1,
  }));
}

export function HomeScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const { data, error, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['my-club'],
    queryFn: getMyClub,
  });
  const {
    data: seasonData,
    error: seasonError,
    isLoading: isSeasonLoading,
    isRefetching: isSeasonRefetching,
    refetch: refetchSeason,
  } = useQuery({
    queryKey: ['my-season'],
    queryFn: getMySeason,
  });
  const club = data?.club;
  const mySeason = seasonData;
  const {
    data: tacticData,
    isRefetching: isTacticRefetching,
    refetch: refetchTactic,
  } = useQuery({
    enabled: Boolean(club),
    queryKey: ['my-tactic'],
    queryFn: getMyTactic,
  });

  const logout = async () => {
    await authTokenStorage.remove();
    queryClient.clear();
    router.replace('/login');
  };

  const refreshDashboard = () => {
    refetch();
    refetchSeason();
    if (club) {
      refetchTactic();
    }
  };

  const rankingRows =
    mySeason?.standings.length && mySeason.standings.length > 0
      ? mySeason.standings.slice(0, 14).map((standing) => ({
          clubName: standing.clubName,
          isCurrent: standing.clubId === club?.id || standing.clubName === club?.name,
          points: standing.points,
          position: standing.position,
        }))
      : createFallbackRankingRows(club?.name ?? 'Bejaia FC');

  const clubName = club?.name ?? 'Bejaia FC';
  const divisionName = mySeason?.division.name ?? 'Ligue 1 Algérie';
  const seasonName = mySeason?.season.name ?? 'Saison 2026';
  const scheduledMatches =
    mySeason?.scheduledMatches.length && mySeason.scheduledMatches.length > 0
      ? mySeason.scheduledMatches
      : mySeason?.nextMatch
        ? [mySeason.nextMatch]
        : [];
  const calendarItems = buildHomeCalendarItems(scheduledMatches);
  const startingElevenOverall = getStartingElevenOverall(tacticData?.tactic);

  return (
    <ImageBackground
      testID="home-background"
      resizeMode="cover"
      source={stadiumBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={[]} style={styles.screen}>
        <View
          testID="home-dashboard-content"
          style={[
            styles.content,
            {
              gap: scale.s(4),
              paddingBottom: scale.s(48),
              paddingHorizontal: scale.sx(18),
              paddingTop: scale.sy(3),
            },
          ]}>
          <View style={[styles.topControls, { left: scale.sx(16), right: scale.sx(16), top: scale.sy(6) }]}>
            <RoundButton icon={Menu} label="Menu principal" scale={scale} />
            <View style={[styles.topRightActions, { gap: scale.s(5) }]}>
              <RoundButton icon={Bell} label="Notifications" scale={scale} withDot />
              <RoundButton icon={RefreshCw} label="Rafraichir" onPress={refreshDashboard} scale={scale} />
              <RoundButton icon={LogOut} label="Déconnexion" onPress={logout} scale={scale} tone="#FFB4B4" />
            </View>
          </View>

          <View style={[styles.logoArea, { height: scale.s(42) }]}>
            <AppText style={textStyle(scale, 18, styles.logoMain)}>DZ</AppText>
            <View style={styles.logoTextBlock}>
              <AppText style={textStyle(scale, 9, styles.logoFootball)}>Football</AppText>
              <AppText style={textStyle(scale, 10, styles.logoYear)}>2026</AppText>
            </View>
            <View style={[styles.pageTitleRow, { gap: scale.s(8), marginTop: scale.s(-2) }]}>
              <View style={[styles.titleLine, { width: scale.s(28) }]} />
              <AppText style={textStyle(scale, 13, styles.pageTitle)}>Accueil</AppText>
              <View style={[styles.titleLine, { width: scale.s(28) }]} />
            </View>
          </View>

          {isLoading ? (
            <HudPanel scale={scale} style={styles.loadingPanel}>
              <ActivityIndicator color="#8DFF1A" />
            </HudPanel>
          ) : error ? (
            <HudPanel scale={scale}>
              <AppText style={textStyle(scale, 11, styles.errorText)}>Impossible de charger le club.</AppText>
            </HudPanel>
          ) : club ? (
            <>
              <HudPanel scale={scale} style={[styles.clubHeader, { height: scale.s(46), padding: scale.s(4) }]}>
                <View style={[styles.crest, { height: scale.s(34), width: scale.s(31) }]}>
                  <AppText style={textStyle(scale, 7, styles.crestTop)}>{club.city.slice(0, 6)}</AppText>
                  <Shield color="#F7D57A" size={scale.s(16)} strokeWidth={2.4} />
                  <AppText style={textStyle(scale, 9, styles.crestBottom)}>FC</AppText>
                </View>

                <View style={styles.clubIdentity}>
                  <AppText numberOfLines={1} style={textStyle(scale, 12, styles.clubName)}>
                    {clubName}
                  </AppText>
                  <AppText style={textStyle(scale, 9, styles.clubMeta)}>
                    {seasonName} <AppText style={styles.greenDot}>•</AppText> {divisionName}
                  </AppText>

                </View>

                <View style={[styles.headerStats, { gap: scale.s(4) }]}>
                  <MetricBox icon={WalletCards} label="Budget" scale={scale} value="42,5 M DZD" />
                  <MetricBox icon={Shield} label="Note XI" scale={scale} value={startingElevenOverall} />
                  <MetricBox icon={TrendingUp} label="Forme" scale={scale} value="4V - 1N" />
                </View>
              </HudPanel>

              <View testID="home-main-grid" style={[styles.dashboardGrid, { gap: scale.s(5) }]}>
                <View style={[styles.leftColumn, { gap: scale.s(4), width: '36.5%' }]}>
                  <HudPanel
                    scale={scale}
                    style={[styles.nextMatchPanel, { flex: 0, height: scale.s(90) }]}
                    testID="home-next-match-panel">
                    <PanelTitle icon={CalendarDays} scale={scale} tag={divisionName} title="Prochain match" />
                    {seasonError ? (
                      <AppText style={textStyle(scale, 9, styles.errorText)}>Impossible de charger la saison.</AppText>
                    ) : isSeasonLoading ? (
                      <ActivityIndicator color="#8DFF1A" size="small" />
                    ) : (
                      <View style={[styles.matchContent, { gap: scale.s(3) }]}>
                        <View
                          style={[
                            styles.versusCard,
                            {
                              flex: 0,
                              height: scale.s(42),
                              paddingHorizontal: scale.s(5),
                            },
                          ]}>
                          <TeamBlock name={mySeason?.nextMatch?.homeClubName ?? clubName} scale={scale} />
                          <View style={styles.matchCenter}>
                            <AppText style={textStyle(scale, 17, styles.versus)}>VS</AppText>
                            <AppText numberOfLines={1} style={textStyle(scale, 7, styles.matchupText)}>
                              {mySeason?.nextMatch
                                ? `${mySeason.nextMatch.homeClubName} - ${mySeason.nextMatch.awayClubName}`
                                : `${clubName} - Alger United`}
                            </AppText>
                            <AppText style={textStyle(scale, 8, styles.matchMeta)}>
                              Journée {mySeason?.currentMatchday ?? mySeason?.nextMatch?.matchday ?? 1}
                            </AppText>
                            <AppText numberOfLines={1} style={textStyle(scale, 7, styles.matchMeta)}>
                              {club.stadiumName}
                            </AppText>
                          </View>
                          <TeamBlock away name={mySeason?.nextMatch?.awayClubName ?? 'Alger United'} scale={scale} />
                        </View>
                      </View>
                    )}

                    <View style={[styles.matchActions, { gap: scale.s(5) }]}>
                      <ActionButton icon={CirclePlay} label="Match" primary scale={scale} />
                      <ActionButton icon={ChartNoAxesCombined} label="Classement" scale={scale} />
                    </View>
                  </HudPanel>

                  <HudPanel
                    scale={scale}
                    style={[styles.rankingPanel, { gap: 0, padding: scale.s(4) }]}
                    testID="home-ranking-panel">
                    <PanelTitle icon={Trophy} scale={scale} tag={divisionName} title="Classement" />
                    <View style={[styles.tableHeader, { minHeight: scale.s(9), paddingHorizontal: scale.s(4) }]}>
                      <AppText style={textStyle(scale, 7, styles.tableHeadPos)}>POS</AppText>
                      <AppText style={textStyle(scale, 7, styles.tableHeadClub)}>CLUB</AppText>
                      <AppText style={textStyle(scale, 7, styles.tableHeadPts)}>PTS</AppText>
                    </View>
                    <ScrollView
                      contentContainerStyle={[styles.tableScrollContent, { paddingBottom: scale.s(3) }]}
                      nestedScrollEnabled
                      showsVerticalScrollIndicator={false}
                      style={styles.tableScroll}
                      testID="home-ranking-scroll">
                      {rankingRows.map((row) => (
                        <View
                          key={`${row.position}-${row.clubName}`}
                          style={[
                            styles.tableRow,
                            { minHeight: scale.s(12), paddingHorizontal: scale.s(4) },
                            row.isCurrent && styles.tableRowCurrent,
                          ]}>
                          <AppText style={textStyle(scale, 8, [styles.tablePos, row.isCurrent && styles.currentText])}>
                            {row.position}
                          </AppText>
                          <AppText numberOfLines={1} style={textStyle(scale, 8, [styles.tableClub, row.isCurrent && styles.currentText])}>
                            {row.clubName}
                          </AppText>
                          <AppText style={textStyle(scale, 8, styles.tablePts)}>{row.points}</AppText>
                        </View>
                      ))}
                    </ScrollView>
                  </HudPanel>

                  <HudPanel scale={scale} style={[styles.formPanel, { flex: 0, height: scale.s(24), paddingVertical: scale.s(3) }]}>
                    <View style={[styles.panelTitleGroup, { gap: scale.s(5) }]}>
                      <Activity color="#EAF3FF" size={scale.s(10)} strokeWidth={2.5} />
                      <AppText style={textStyle(scale, 10, styles.panelTitle)}>Forme récente</AppText>
                    </View>
                    {['V', 'V', 'N', 'V', 'D'].map((result, index) => (
                      <View
                        key={`${result}-${index}`}
                        style={[
                          styles.formBubble,
                          { height: scale.s(14), width: scale.s(14) },
                          result === 'D' && styles.formBubbleLoss,
                          result === 'N' && styles.formBubbleDraw,
                        ]}>
                        <AppText style={textStyle(scale, 10, styles.formBubbleText)}>{result}</AppText>
                      </View>
                    ))}
                  </HudPanel>
                </View>

                <View style={[styles.rightColumn, { gap: scale.s(4) }]}>
                  <HudPanel
                    scale={scale}
                    style={[styles.shortcutsPanel, { flex: 0, gap: scale.s(4), height: scale.s(76), padding: scale.s(5) }]}>
                    <View style={[styles.panelTitleGroup, { gap: scale.s(5) }]}>
                      <Link color="#EAF3FF" size={scale.s(12)} strokeWidth={2.5} />
                      <AppText style={textStyle(scale, 11, styles.panelTitle)}>Raccourcis</AppText>
                    </View>
                    <View style={[styles.shortcutsGrid, { gap: scale.s(6) }]}>
                      {shortcuts.map((item) => (
                        <ShortcutButton key={item.title} item={item} scale={scale} />
                      ))}
                    </View>
                  </HudPanel>

                  <View style={[styles.infoGrid, { gap: scale.s(5) }]}>
                    <HudPanel scale={scale} style={styles.infoPanel}>
                      <PanelTitle icon={CalendarDays} scale={scale} tag={divisionName} title="Calendrier" />
                      {seasonError ? (
                        <AppText style={textStyle(scale, 9, styles.errorText)}>Calendrier indisponible.</AppText>
                      ) : isSeasonLoading ? (
                        <ActivityIndicator color="#8DFF1A" size="small" />
                      ) : calendarItems.length > 0 ? (
                        <ScrollView
                          contentContainerStyle={[styles.calendarScrollContent, { paddingBottom: scale.s(3) }]}
                          nestedScrollEnabled
                          showsVerticalScrollIndicator={false}
                          style={styles.calendarScroll}
                          testID="home-calendar-scroll">
                          {calendarItems.map((item) =>
                            item.type === 'match' ? (
                              <CalendarMatchRow key={item.match.id} item={item} scale={scale} />
                            ) : (
                              <CalendarBreakRow key={item.id} item={item} scale={scale} />
                            ),
                          )}
                        </ScrollView>
                      ) : (
                        <AppText style={textStyle(scale, 8, styles.mutedText)}>Aucun match programmé.</AppText>
                      )}
                    </HudPanel>

                    <HudPanel scale={scale} style={styles.infoPanel}>
                      <View style={[styles.panelTitleGroup, { gap: scale.s(5) }]}>
                        <Newspaper color="#EAF3FF" size={scale.s(12)} strokeWidth={2.5} />
                        <AppText style={textStyle(scale, 11, styles.panelTitle)}>Actualités</AppText>
                      </View>
                      {news.map((item) => {
                        const Icon = item.icon;
                        return (
                          <View key={item.text} style={[styles.newsRow, { gap: scale.s(4), minHeight: scale.s(17), paddingHorizontal: scale.s(5) }]}>
                            <View style={[styles.newsIcon, { height: scale.s(15), width: scale.s(15) }]}>
                              <Icon color="#8DFF1A" size={scale.s(9)} strokeWidth={2.5} />
                            </View>
                            <AppText numberOfLines={1} style={textStyle(scale, 7, styles.newsText)}>
                              {item.text}
                            </AppText>
                          </View>
                        );
                      })}
                    </HudPanel>
                  </View>
                </View>
              </View>
            </>
          ) : (
            <HudPanel scale={scale}>
              <AppText style={textStyle(scale, 11, styles.mutedText)}>Aucun club trouvé.</AppText>
            </HudPanel>
          )}

          {(isRefetching || isSeasonRefetching || isTacticRefetching) && (
            <AppText style={textStyle(scale, 9, styles.syncText)}>Synchronisation...</AppText>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function RoundButton({
  icon: Icon,
  label,
  onPress,
  scale,
  tone = '#EAF3FF',
  withDot = false,
}: {
  icon: DashboardIcon;
  label: string;
  onPress?: () => void;
  scale: GameScale;
  tone?: string;
  withDot?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.roundButton,
        { height: scale.s(30), width: scale.s(30) },
        pressed && styles.pressedSoft,
      ]}>
      <Icon color={tone} size={scale.s(16)} strokeWidth={2.5} />
      {withDot && <View style={[styles.notificationDot, { height: scale.s(7), width: scale.s(7) }]} />}
    </Pressable>
  );
}

function MetricBox({ icon: Icon, label, scale, value }: { icon: DashboardIcon; label: string; scale: GameScale; value: string }) {
  return (
    <View style={[styles.metricBox, { gap: scale.s(3), minHeight: scale.s(26), minWidth: scale.s(78), paddingHorizontal: scale.s(5) }]}>
      <Icon color="#EAF3FF" size={scale.s(12)} strokeWidth={2.2} />
      <View>
        <AppText style={textStyle(scale, 7, styles.metricLabel)}>{label}</AppText>
        <AppText style={textStyle(scale, 10, styles.metricValue)}>{value}</AppText>
      </View>
    </View>
  );
}

function PanelTitle({
  icon: Icon,
  scale,
  tag,
  title,
}: {
  icon: DashboardIcon;
  scale: GameScale;
  tag?: string;
  title: string;
}) {
  return (
    <View style={styles.panelHeader}>
      <View style={[styles.panelTitleGroup, { gap: scale.s(5) }]}>
        <Icon color="#EAF3FF" size={scale.s(10)} strokeWidth={2.5} />
        <AppText style={textStyle(scale, 9, styles.panelTitle)}>{title}</AppText>
      </View>
      {tag && (
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.panelTag)}>
          {tag}
        </AppText>
      )}
    </View>
  );
}

function TeamBlock({ away = false, name, scale }: { away?: boolean; name: string; scale: GameScale }) {
  return (
    <View style={[styles.teamBlock, { gap: scale.s(3) }]}>
      <View style={[away ? styles.miniCrestAway : styles.miniCrest, { height: scale.s(30), width: scale.s(27) }]}>
        {away ? (
          <Shield color="#FFFFFF" size={scale.s(13)} strokeWidth={2.5} />
        ) : (
          <AppText style={textStyle(scale, 8, styles.miniCrestText)}>{name.slice(0, 2)}</AppText>
        )}
      </View>
      <AppText numberOfLines={1} style={textStyle(scale, 7, styles.teamName)}>
        {name}
      </AppText>
    </View>
  );
}

function ActionButton({
  icon: Icon,
  label,
  primary = false,
  scale,
}: {
  icon: DashboardIcon;
  label: string;
  primary?: boolean;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push(label === 'Jouer le match' ? '/match' : '/match')}
      style={({ pressed }) => [
        primary ? styles.primaryAction : styles.secondaryAction,
        { gap: scale.s(3), minHeight: scale.s(19) },
        pressed && styles.pressed,
      ]}>
      <Icon color="#FFFFFF" size={scale.s(9)} strokeWidth={2.5} />
      <AppText style={textStyle(scale, 7, primary ? styles.primaryActionText : styles.secondaryActionText)}>
        {label}
      </AppText>
    </Pressable>
  );
}

function CalendarMatchRow({ item, scale }: { item: Extract<CalendarItem, { type: 'match' }>; scale: GameScale }) {
  const { match } = item;

  return (
    <View style={[styles.calendarRow, { gap: scale.s(4), minHeight: scale.s(17), paddingHorizontal: scale.s(5) }]}>
      <View style={[styles.calendarBadge, { minHeight: scale.s(15), width: scale.s(34) }]}>
        <AppText style={textStyle(scale, 6, styles.calendarBadgeText)}>Jour {item.dayNumber}</AppText>
      </View>
      <View style={styles.calendarBody}>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.calendarTeams)}>
          {match.homeClubName} - {match.awayClubName}
        </AppText>
        <View style={styles.calendarMetaRow}>
          <AppText numberOfLines={1} style={textStyle(scale, 6, styles.calendarStatus)}>
            Journée {match.matchday}
          </AppText>
          <AppText numberOfLines={1} style={textStyle(scale, 6, styles.calendarStatusStrong)}>
            Programmé
          </AppText>
        </View>
      </View>
    </View>
  );
}

function CalendarBreakRow({ item, scale }: { item: Extract<CalendarItem, { type: 'break' }>; scale: GameScale }) {
  return (
    <View style={[styles.calendarRow, styles.calendarBreakRow, { gap: scale.s(4), minHeight: scale.s(17), paddingHorizontal: scale.s(5) }]}>
      <View style={[styles.calendarBadge, styles.calendarBreakBadge, { minHeight: scale.s(15), width: scale.s(34) }]}>
        <AppText style={textStyle(scale, 6, styles.calendarBadgeText)}>Jour {item.dayNumber}</AppText>
      </View>
      <View style={styles.calendarBody}>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.calendarTeams)}>
          Vacances
        </AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 6, styles.calendarStatusStrong)}>
          Recrutement ouvert
        </AppText>
      </View>
    </View>
  );
}

function ShortcutButton({ item, scale }: { item: ShortcutItem; scale: GameScale }) {
  const Icon = item.icon;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.title}
      onPress={() => router.push(item.route)}
      style={({ pressed }) => [
        styles.shortcutButton,
        { minHeight: scale.s(50), paddingHorizontal: scale.s(4) },
        pressed && styles.pressed,
      ]}>
      <Icon color="#EAF3FF" size={scale.s(18)} strokeWidth={2.4} />
      <AppText style={textStyle(scale, 7, styles.shortcutText)}>{item.title}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,5,15,0.35)',
  },
  background: {
    flex: 1,
  },
  clubHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    flexShrink: 0,
  },
  clubIdentity: {
    flex: 1,
    minWidth: 0,
  },
  clubMeta: {
    color: '#AFC7D8',
    fontWeight: '700',
  },
  clubName: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  calendarBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.12)',
    borderColor: 'rgba(141,255,26,0.55)',
    borderRadius: 5,
    borderWidth: 1,
    justifyContent: 'center',
  },
  calendarBadgeText: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'center',
  },
  calendarBody: {
    flex: 1,
    minWidth: 0,
  },
  calendarBreakBadge: {
    backgroundColor: 'rgba(247,213,122,0.14)',
    borderColor: 'rgba(247,213,122,0.58)',
  },
  calendarBreakRow: {
    backgroundColor: 'rgba(247,213,122,0.08)',
  },
  calendarMetaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  calendarRow: {
    alignItems: 'center',
    borderColor: 'rgba(120,210,255,0.16)',
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
  },
  calendarScroll: {
    flex: 1,
    minHeight: 0,
  },
  calendarScrollContent: {
    gap: 3,
  },
  calendarStatus: {
    color: '#AFC7D8',
    fontWeight: '800',
  },
  calendarStatusStrong: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  calendarTeams: {
    color: '#EAF3FF',
    fontWeight: '800',
  },
  content: {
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
    fontWeight: '900',
  },
  crestTop: {
    color: '#FFFFFF',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  currentText: {
    color: '#8DFF1A',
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
    fontWeight: '800',
    textAlign: 'center',
  },
  formBubble: {
    alignItems: 'center',
    borderColor: '#8DFF1A',
    borderRadius: 999,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  formBubbleDraw: {
    borderColor: '#AFC7D8',
  },
  formBubbleLoss: {
    borderColor: '#FF3D3D',
  },
  formBubbleText: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  formPanel: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  greenDot: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  headerStats: {
    flexDirection: 'row',
  },
  infoGrid: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
  infoPanel: {
    flex: 1,
    minHeight: 0,
  },
  leftColumn: {
    height: '100%',
    minHeight: 0,
  },
  loadingPanel: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  logoArea: {
    alignItems: 'center',
    flexShrink: 0,
    justifyContent: 'center',
  },
  logoFootball: {
    color: '#FFFFFF',
    fontStyle: 'italic',
    fontWeight: '900',
  },
  logoMain: {
    color: '#FFFFFF',
    fontStyle: 'italic',
    fontWeight: '900',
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
    color: '#8DFF1A',
    fontWeight: '900',
    marginTop: -4,
  },
  matchActions: {
    flexDirection: 'row',
  },
  matchCenter: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  matchContent: {
    flex: 1,
    minHeight: 0,
  },
  matchMeta: {
    color: '#EAF3FF',
    fontWeight: '800',
    textAlign: 'center',
  },
  matchupText: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'center',
  },
  metricBox: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.76)',
    borderColor: 'rgba(120,210,255,0.25)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
  },
  metricLabel: {
    color: '#AFC7D8',
    fontWeight: '700',
  },
  metricValue: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  miniCrest: {
    alignItems: 'center',
    backgroundColor: '#062B50',
    borderColor: '#D7B46E',
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: 'center',
  },
  miniCrestAway: {
    alignItems: 'center',
    backgroundColor: '#101821',
    borderColor: '#D7B46E',
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: 'center',
  },
  miniCrestText: {
    color: '#FFFFFF',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  mutedText: {
    color: '#AFC7D8',
    fontWeight: '700',
    textAlign: 'center',
  },
  newsIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.12)',
    borderColor: 'rgba(141,255,26,0.55)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  newsRow: {
    alignItems: 'center',
    borderColor: 'rgba(120,210,255,0.16)',
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
  },
  newsText: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '700',
  },
  nextMatchPanel: {
    minHeight: 0,
  },
  notificationDot: {
    backgroundColor: '#8DFF1A',
    borderColor: '#DDFBCB',
    borderRadius: 999,
    borderWidth: 1,
    position: 'absolute',
    right: 4,
    top: 4,
  },
  pageTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  pageTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  panel: {
    backgroundColor: 'rgba(2,20,35,0.78)',
    borderColor: 'rgba(120,210,255,0.25)',
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#081B2C',
    shadowOffset: { height: 5, width: 0 },
    shadowOpacity: 0.38,
    shadowRadius: 10,
  },
  panelHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  panelTag: {
    color: '#8DFF1A',
    fontWeight: '800',
    maxWidth: 92,
    textAlign: 'right',
  },
  panelTitle: {
    color: '#EAF3FF',
    fontWeight: '900',
  },
  panelTitleGroup: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  pressedSoft: {
    opacity: 0.72,
  },
  primaryAction: {
    alignItems: 'center',
    backgroundColor: '#68C92D',
    borderColor: '#A6F16B',
    borderRadius: 6,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  rankingPanel: {
    flex: 1,
    minHeight: 0,
  },
  rightColumn: {
    flex: 1,
    height: '100%',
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
  screen: {
    flex: 1,
  },
  secondaryAction: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderColor: 'rgba(120,210,255,0.32)',
    borderRadius: 6,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: '#EAF3FF',
    fontWeight: '900',
  },
  shortcutButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(120,210,255,0.28)',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    gap: 2,
    justifyContent: 'center',
  },
  shortcutText: {
    color: '#EAF3FF',
    fontWeight: '900',
    textAlign: 'center',
  },
  shortcutsGrid: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
  shortcutsPanel: {
    minHeight: 0,
  },
  syncText: {
    bottom: 4,
    color: '#AFC7D8',
    fontWeight: '800',
    position: 'absolute',
    right: 16,
  },
  tableClub: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '800',
  },
  tableHeadClub: {
    color: '#AFC7D8',
    flex: 1,
    fontWeight: '900',
  },
  tableHeadPos: {
    color: '#AFC7D8',
    fontWeight: '900',
    textAlign: 'center',
    width: 24,
  },
  tableHeadPts: {
    color: '#AFC7D8',
    fontWeight: '900',
    textAlign: 'right',
    width: 28,
  },
  tableHeader: {
    flexDirection: 'row',
  },
  tableScroll: {
    flex: 1,
    minHeight: 0,
  },
  tableScrollContent: {
    gap: 1,
  },
  tablePos: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
    width: 24,
  },
  tablePts: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'right',
    width: 28,
  },
  tableRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(120,210,255,0.12)',
    borderBottomWidth: 1,
    flexDirection: 'row',
  },
  tableRowCurrent: {
    backgroundColor: 'rgba(141,255,26,0.12)',
    borderColor: '#8DFF1A',
    borderRadius: 6,
    borderWidth: 1,
  },
  teamBlock: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  teamName: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  titleLine: {
    backgroundColor: '#8DFF1A',
    height: 1,
  },
  topControls: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'absolute',
    zIndex: 2,
  },
  topRightActions: {
    flexDirection: 'row',
  },
  versus: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  versusCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(3,16,28,0.45)',
    borderColor: 'rgba(120,210,255,0.18)',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
});
