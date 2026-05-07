import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  Activity,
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
  TrendingUp,
  Trophy,
  Users,
  WalletCards,
  X,
} from 'lucide-react-native';
import { type PropsWithChildren, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  type ImageSourcePropType,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authTokenStorage } from '@/core/storage/auth-token-storage';
import { getCurrentUser } from '@/features/auth/api/auth-api';
import { ClubAssetImage } from '@/features/clubs/components/club-asset-image';
import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMySeason, type MySeason } from '@/features/competitions/api/competitions-api';
import { getMyClubFacilities, type FacilitiesOffice, type FacilityBoostType } from '@/features/facilities/api/facilities-api';
import { MatchDetailsModal } from '@/features/competitions/screens/standings-screen';
import {
  formatMatchScore,
  getMatchLiveStatus,
  getMatchStatusLabel,
} from '@/features/matches/match-live-status';
import { getMyDivisionNews, type LeagueNewsArticle } from '@/features/news/api/news-api';
import { useFixtureUpdatesSocket, useLeagueNewsSocket } from '@/features/news/api/news-realtime';
import { useFriendsSocket } from '@/features/friends/api/friends-realtime';
import { FriendsButton } from '@/features/friends/components/friends-button';
import { ManagerNotificationsButton } from '@/features/notifications/components/manager-notifications-button';
import { getMyTactic, type Tactic } from '@/features/tactics/api/tactics-api';
import { AppText } from '@/shared/components/app-text';
import { GameTopButton, GameTopControls } from '@/shared/components/game-top-controls';
import { formatHourLabel } from '@/shared/formatters/time-format';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');
const boostAttributeImage = require('../../../../assets/images/boosts/boost-attribute.png');
const boostCareImage = require('../../../../assets/images/boosts/boost-care.png');
const boostFatigueImage = require('../../../../assets/images/boosts/boost-fatigue.png');
const boostMoraleImage = require('../../../../assets/images/boosts/boost-morale.png');
const firstSeasonMatchTimestamp = Date.UTC(2026, 4, 6, 19, 0, 0);
const ALGERIA_TIME_ZONE = 'Africa/Algiers';
const ALGERIA_UTC_OFFSET_MS = 60 * 60 * 1000;
const PRE_MATCH_CONFERENCE_CUTOFF_MS = 10 * 60 * 1000;
const POST_MATCH_SAME_DAY_WINDOW_MS = 60 * 60 * 1000;
const millisecondsPerDay = 24 * 60 * 60 * 1000;
const firstHalfMatchdayCount = 13;
const returnLegStartMatchday = firstHalfMatchdayCount + 1;
const finalMatchday = firstHalfMatchdayCount * 2;

type DashboardIcon = typeof Trophy;
type BoostBalance = FacilitiesOffice['boostBalances'][number];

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

const boostImageByType: Record<FacilityBoostType, ImageSourcePropType> = {
  ATTRIBUTE: boostAttributeImage,
  CARE: boostCareImage,
  FATIGUE: boostFatigueImage,
  MORALE: boostMoraleImage,
};

const homeBoostPresentation: {
  image: ImageSourcePropType;
  label: string;
  type: FacilityBoostType;
}[] = [
  { image: boostImageByType.MORALE, label: 'Boost moral', type: 'MORALE' },
  { image: boostImageByType.ATTRIBUTE, label: 'Boost attribut', type: 'ATTRIBUTE' },
  { image: boostImageByType.FATIGUE, label: 'Boost fatigue', type: 'FATIGUE' },
  { image: boostImageByType.CARE, label: 'Boost soins', type: 'CARE' },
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
  const sortedMatches = matches.slice().sort(compareCalendarMatches);
  const hasReturnLeg = sortedMatches.some((match) => match.matchday > firstHalfMatchdayCount);
  const hasSeasonEnd = sortedMatches.some((match) => match.matchday >= finalMatchday);
  const items: CalendarItem[] = [];
  let hasInsertedReturnBreak = false;

  for (const match of sortedMatches) {
    if (match.matchday === returnLegStartMatchday && hasReturnLeg && !hasInsertedReturnBreak) {
      items.push(...createBreakItems(returnLegStartMatchday, 3, 'mid-season'));
      hasInsertedReturnBreak = true;
    }

    items.push({
      dayNumber: getCalendarDayNumberForMatch(match),
      match,
      type: 'match',
    });
  }

  if (hasSeasonEnd) {
    items.push(...createBreakItems(getDayNumberForMatchday(finalMatchday) + 1, 10, 'season-end'));
  }

  return items;
}

export function resolveHomeNextMatch(matches: ScheduledMatch[], apiNextMatch: ScheduledMatch | null, currentMatchday: number) {
  const unplayedMatches = matches
    .filter((match) => !isMatchPlayed(match))
    .sort(compareMatchesByKickoff);
  const eligibleMatches = unplayedMatches.filter(
    (match) => match.competitionType === 'FRIENDLY' || match.matchday >= currentMatchday,
  );
  const managerNextMatch =
    eligibleMatches[0] ??
    unplayedMatches[0] ??
    null;

  if (!managerNextMatch) {
    return apiNextMatch;
  }
  if (!apiNextMatch || isMatchPlayed(apiNextMatch)) {
    return managerNextMatch;
  }

  return [apiNextMatch, managerNextMatch].sort(compareMatchesByKickoff)[0] ?? managerNextMatch;
}

export function resolveHomePostMatchConferenceMatch(matches: ScheduledMatch[], nowMs = Date.now()) {
  return matches
    .filter((match) => isHomePostMatchConferenceOpen(match, matches, nowMs))
    .sort((left, right) => (getPlayedAtTime(right) ?? 0) - (getPlayedAtTime(left) ?? 0))[0] ?? null;
}

function compareCalendarMatches(left: ScheduledMatch, right: ScheduledMatch) {
  const leftDay = getCalendarDayNumberForMatch(left);
  const rightDay = getCalendarDayNumberForMatch(right);

  if (leftDay !== rightDay) {
    return leftDay - rightDay;
  }

  return (left.scheduledAt ?? '').localeCompare(right.scheduledAt ?? '');
}

function compareMatchesByKickoff(left: ScheduledMatch, right: ScheduledMatch) {
  const leftTime = getMatchScheduledTime(left);
  const rightTime = getMatchScheduledTime(right);

  if (leftTime !== rightTime) {
    return leftTime - rightTime;
  }

  return getCalendarDayNumberForMatch(left) - getCalendarDayNumberForMatch(right);
}

function createBreakItems(startDay: number, count: number, prefix: string): CalendarItem[] {
  return Array.from({ length: count }, (_, index) => ({
    dayNumber: startDay + index,
    id: `${prefix}-${index + 1}`,
    type: 'break',
  }));
}

function getDayNumberForMatchday(matchday: number) {
  return matchday <= firstHalfMatchdayCount ? matchday : matchday + 3;
}

function getCalendarDayNumberForMatch(match: ScheduledMatch) {
  if (match.competitionType === 'FRIENDLY') {
    return getDayNumberForScheduledAt(match.scheduledAt) ?? Math.max(1, getDayNumberForMatchday(match.matchday));
  }

  return getDayNumberForMatchday(match.matchday);
}

function getDayNumberForScheduledAt(scheduledAt?: string | null) {
  const time = getScheduledAtTime(scheduledAt);
  if (time === null) {
    return null;
  }

  const dayNumber = Math.floor((time - firstSeasonMatchTimestamp) / millisecondsPerDay) + 1;
  return Math.max(1, dayNumber);
}

function getMatchScheduledTime(match: ScheduledMatch) {
  return getScheduledAtTime(match.scheduledAt) ?? Number.POSITIVE_INFINITY;
}

function getPlayedAtTime(match: ScheduledMatch) {
  return getScheduledAtTime(match.playedAt);
}

function getScheduledAtTime(value?: string | null) {
  if (!value) {
    return null;
  }

  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

function isHomePostMatchConferenceOpen(match: ScheduledMatch, matches: ScheduledMatch[], nowMs: number) {
  const playedMs = getPlayedAtTime(match);
  if (!isMatchPlayed(match) || playedMs === null || nowMs < playedMs) {
    return false;
  }

  return nowMs <= getHomePostMatchConferenceClosesAt(match, matches, playedMs);
}

function getHomePostMatchConferenceClosesAt(match: ScheduledMatch, matches: ScheduledMatch[], playedMs: number) {
  const hasLaterSameDayMatch = matches.some((candidate) => {
    if (candidate.id === match.id || isMatchPlayed(candidate)) {
      return false;
    }

    const scheduledMs = getMatchScheduledTime(candidate);
    return (
      Number.isFinite(scheduledMs) &&
      scheduledMs > playedMs &&
      isSameAlgiersDay(playedMs, scheduledMs)
    );
  });

  if (hasLaterSameDayMatch) {
    return playedMs + POST_MATCH_SAME_DAY_WINDOW_MS;
  }

  return getEndOfAlgiersDayMs(playedMs);
}

function isSameAlgiersDay(leftMs: number, rightMs: number) {
  return getAlgiersDayNumber(leftMs) === getAlgiersDayNumber(rightMs);
}

function getAlgiersDayNumber(timeMs: number) {
  return Math.floor((timeMs + ALGERIA_UTC_OFFSET_MS) / millisecondsPerDay);
}

function getEndOfAlgiersDayMs(timeMs: number) {
  return (getAlgiersDayNumber(timeMs) + 1) * millisecondsPerDay - ALGERIA_UTC_OFFSET_MS - 1;
}

function isPreMatchConferenceAvailable(match: ScheduledMatch, nowMs: number) {
  const scheduledMs = getMatchScheduledTime(match);
  return !Number.isFinite(scheduledMs) || nowMs <= scheduledMs - PRE_MATCH_CONFERENCE_CUTOFF_MS;
}

function getCalendarDate(dayNumber: number, scheduledAt?: string | null) {
  if (scheduledAt) {
    const date = new Date(scheduledAt);
    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  return new Date(firstSeasonMatchTimestamp + (dayNumber - 1) * millisecondsPerDay);
}

function formatCalendarDate(dayNumber: number, scheduledAt?: string | null) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    timeZone: ALGERIA_TIME_ZONE,
    year: 'numeric',
  }).format(getCalendarDate(dayNumber, scheduledAt));
}

function formatCalendarTime(dayNumber: number, scheduledAt?: string | null) {
  return formatHourLabel(getCalendarDate(dayNumber, scheduledAt), { timeZone: ALGERIA_TIME_ZONE });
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
    clubId: null,
    clubName: name,
    crestUrl: null,
    isCurrent: name === clubName,
    isPromotionZone: index < 3,
    isRelegationZone: index >= clubs.length - 3,
    points: Math.max(12, 52 - index * 3),
    position: index + 1,
  }));
}

function mergeNewsArticles(
  realtimeArticles: LeagueNewsArticle[],
  serverArticles: LeagueNewsArticle[],
) {
  const seen = new Set<string>();

  return [...realtimeArticles, ...serverArticles]
    .filter((article) => {
      if (seen.has(article.id)) {
        return false;
      }
      seen.add(article.id);
      return true;
    })
    .slice(0, 20)
    .map((article) => ({
      article,
      icon: getNewsIcon(article.type),
      text: article.title,
    }));
}

function getNewsIcon(type: LeagueNewsArticle['type']) {
  if (type === 'PLAYER_TOP_ASSIST' || type === 'PLAYER_TOP_SCORER' || type === 'PLAYER_MOTM') {
    return Trophy;
  }

  return Newspaper;
}

function formatRecentForm(form: ('D' | 'N' | 'V')[]) {
  if (form.length === 0) {
    return '-';
  }

  const wins = form.filter((result) => result === 'V').length;
  const draws = form.filter((result) => result === 'N').length;
  const losses = form.filter((result) => result === 'D').length;

  return [
    wins ? `${wins}V` : null,
    draws ? `${draws}N` : null,
    losses ? `${losses}D` : null,
  ].filter(Boolean).join(' - ');
}

function formatCompactMoney(value: number) {
  const absolute = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (absolute >= 1_000_000) {
    const millions = absolute / 1_000_000;
    const formatted = Number.isInteger(millions) ? millions.toFixed(0) : millions.toFixed(1).replace('.', ',');
    return `${sign}${formatted} M DZD`;
  }

  return `${sign}${Math.round(absolute).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD`;
}

export function HomeScreen() {
  const scale = useGameScale();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [realtimeNews, setRealtimeNews] = useState<LeagueNewsArticle[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<LeagueNewsArticle | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<{ dayNumber: number; match: ScheduledMatch } | null>(null);
  const { data, error, isLoading, isRefetching } = useQuery({
    queryKey: ['my-club'],
    queryFn: getMyClub,
  });
  const {
    data: seasonData,
    error: seasonError,
    isLoading: isSeasonLoading,
    isRefetching: isSeasonRefetching,
  } = useQuery({
    queryKey: ['my-season'],
    queryFn: getMySeason,
  });
  const club = data?.club;
  const mySeason = seasonData;
  const {
    data: newsData,
    isRefetching: isNewsRefetching,
  } = useQuery({
    enabled: Boolean(club),
    queryKey: ['my-division-news'],
    queryFn: getMyDivisionNews,
  });
  const {
    data: tacticData,
    isRefetching: isTacticRefetching,
  } = useQuery({
    enabled: Boolean(club),
    queryKey: ['my-tactic'],
    queryFn: getMyTactic,
  });
  const {
    data: facilitiesData,
    isRefetching: isFacilitiesRefetching,
  } = useQuery({
    enabled: Boolean(club),
    queryFn: getMyClubFacilities,
    queryKey: ['my-club-facilities'],
  });
  const handleRealtimeArticle = useCallback((article: LeagueNewsArticle) => {
    setRealtimeNews((current) =>
      [article, ...current.filter((item) => item.id !== article.id)].slice(0, 20),
    );
  }, []);
  const handleFixturesUpdated = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['my-season'] });
    queryClient.invalidateQueries({ queryKey: ['match-press-conference'] });
  }, [queryClient]);
  useLeagueNewsSocket(mySeason?.division.id, handleRealtimeArticle);
  useFixtureUpdatesSocket(mySeason?.division.id, handleFixturesUpdated);
  const { data: currentUserData } = useQuery({
    queryFn: getCurrentUser,
    queryKey: ['current-user'],
    staleTime: 300_000,
  });
  useFriendsSocket(currentUserData?.user?.id);

  useEffect(() => {
    const intervalId = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(intervalId);
  }, []);

  const logout = async () => {
    await authTokenStorage.remove();
    queryClient.clear();
    router.replace('/login');
  };

  const newsRows = mergeNewsArticles(realtimeNews, newsData?.articles ?? []);

  const rankingRows =
    mySeason?.standings.length && mySeason.standings.length > 0
      ? mySeason.standings.slice(0, 14).map((standing) => ({
          clubId: standing.clubId,
          clubName: standing.clubName,
          crestUrl: standing.crestUrl,
          isCurrent: standing.isCurrentUserClub || standing.clubId === club?.id || standing.clubName === club?.name,
          isPromotionZone: standing.isPromotionZone,
          isRelegationZone: standing.isRelegationZone,
          points: standing.points,
          position: standing.position,
        }))
      : createFallbackRankingRows(club?.name ?? 'Bejaia FC');

  const clubName = club?.name ?? 'Bejaia FC';
  const clubCrestUrl = club?.crestUrl ?? club?.assets?.crest?.url ?? null;
  const budgetLabel = formatCompactMoney(club?.economySummary?.budgetMinor ?? club?.budgetMinor ?? 0);
  const divisionName = mySeason?.division.name ?? 'Ligue 1 Algérie';
  const seasonName = mySeason?.season.name ?? 'Saison 2026';
  const recentForm = mySeason?.recentForm.length ? mySeason.recentForm : [];
  const recentFormLabel = formatRecentForm(recentForm);
  const teamScheduledMatches =
    mySeason?.scheduledMatches.filter(
      (match) =>
        match.isCurrentUserMatch ||
        match.homeClubId === club?.id ||
        match.awayClubId === club?.id ||
        match.homeClubName === clubName ||
        match.awayClubName === clubName,
    ) ?? [];
  const scheduledMatches = teamScheduledMatches.length > 0
    ? teamScheduledMatches
    : mySeason?.nextMatch
      ? [mySeason.nextMatch]
      : [];
  const postMatchConferenceMatch = resolveHomePostMatchConferenceMatch(scheduledMatches, nowMs);
  const nextTeamMatch = resolveHomeNextMatch(scheduledMatches, mySeason?.nextMatch ?? null, mySeason?.currentMatchday ?? 1);
  const activePanelMatch = postMatchConferenceMatch ?? nextTeamMatch;
  const activePanelStatus = activePanelMatch ? getMatchLiveStatus(activePanelMatch, nowMs) : 'unknown';
  const canShowPreMatchConference = Boolean(
    activePanelMatch &&
      !postMatchConferenceMatch &&
      activePanelStatus === 'scheduled' &&
      isPreMatchConferenceAvailable(activePanelMatch, nowMs),
  );
  const primaryMatchActionLabel = postMatchConferenceMatch
    ? 'Conférence après match'
    : activePanelStatus === 'ready'
      ? 'Jouer le match'
      : activePanelStatus === 'live'
        ? 'Match en cours'
        : canShowPreMatchConference
          ? 'Conférence de presse'
          : 'Jouer le match';
  const calendarItems = buildHomeCalendarItems(scheduledMatches);
  const startingElevenOverall = getStartingElevenOverall(tacticData?.tactic);
  const boostBalances = facilitiesData?.facilities.boostBalances ?? [];
  const canOpenMatchDay = Boolean(activePanelMatch);
  const nextMatchDayNumber = activePanelMatch ? getCalendarDayNumberForMatch(activePanelMatch) : 1;
  const nextMatchDateTime = activePanelMatch
    ? `${formatCalendarDate(nextMatchDayNumber, activePanelMatch.scheduledAt)} • ${formatCalendarTime(
        nextMatchDayNumber,
        activePanelMatch.scheduledAt,
      )}`
    : 'Calendrier à confirmer';

  return (
    <ImageBackground
      testID="home-background"
      resizeMode="cover"
      source={stadiumBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <View style={styles.screen}>
        <View
          testID="home-dashboard-content"
          style={[
            styles.content,
            {
              gap: scale.s(4),
              paddingBottom: scale.s(48),
              paddingHorizontal: scale.sx(18),
              paddingTop: Math.max(insets.top, scale.sy(3)),
            },
          ]}>
          <GameTopControls
            left={<GameTopButton icon={Menu} label="Menu principal" scale={scale} />}
            right={[
              <FriendsButton key="friends" scale={scale} />,
              <ManagerNotificationsButton key="notifications" scale={scale} />,
              <GameTopButton icon={LogOut} key="logout" label="Déconnexion" onPress={logout} scale={scale} tone="#FFB4B4" />,
            ]}
            scale={scale}
            style={{ left: scale.sx(16), right: scale.sx(16), top: Math.max(insets.top, scale.sy(6)) }}
          />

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
                <ClubAssetImage
                  fallback={(
                    <>
                      <AppText style={textStyle(scale, 7, styles.crestTop)}>{club.city.slice(0, 6)}</AppText>
                      <Shield color="#F7D57A" size={scale.s(16)} strokeWidth={2.4} />
                      <AppText style={textStyle(scale, 9, styles.crestBottom)}>FC</AppText>
                    </>
                  )}
                  size={scale.s(34)}
                  style={[styles.crest, { width: scale.s(31) }]}
                  testID="home-club-crest-image"
                  url={clubCrestUrl}
                />

                <View style={styles.clubIdentity}>
                  <AppText numberOfLines={1} style={textStyle(scale, 12, styles.clubName)}>
                    {clubName}
                  </AppText>
                  <AppText style={textStyle(scale, 9, styles.clubMeta)}>
                    {seasonName} <AppText style={styles.greenDot}>•</AppText> {divisionName}
                  </AppText>

                </View>

                <BoostBalanceStrip balances={boostBalances} scale={scale} />

                <View style={[styles.headerStats, { gap: scale.s(4) }]}>
                  <MetricBox icon={WalletCards} label="Budget" scale={scale} value={budgetLabel} />
                  <MetricBox icon={Shield} label="Note XI" scale={scale} value={startingElevenOverall} />
                  <MetricBox icon={TrendingUp} label="Forme" scale={scale} value={recentFormLabel} />
                </View>
              </HudPanel>

              <View testID="home-main-grid" style={[styles.dashboardGrid, { gap: scale.s(5) }]}>
                <View style={[styles.leftColumn, { gap: scale.s(4), width: '36.5%' }]}>
                  <HudPanel
                    scale={scale}
                    style={[styles.nextMatchPanel, { flex: 0, height: scale.s(106) }]}
                    testID="home-next-match-panel">
                    <PanelTitle icon={CalendarDays} scale={scale} tag={divisionName} title="Prochain match" />
                    {seasonError ? (
                      <AppText style={textStyle(scale, 9, styles.errorText)}>Impossible de charger la saison.</AppText>
                    ) : isSeasonLoading ? (
                      <ActivityIndicator color="#8DFF1A" size="small" />
                    ) : (
                      <View
                        style={[styles.matchContent, { gap: scale.s(3) }]}
                        testID="home-next-match-content">
                        <Pressable
                          accessibilityLabel={`Ouvrir fiche match ${
                            activePanelMatch
                              ? `${activePanelMatch.homeClubName} - ${activePanelMatch.awayClubName}`
                              : `${clubName} - Alger United`
                          }`}
                          accessibilityRole="button"
                          onPress={() => {
                            if (activePanelMatch) {
                              setSelectedMatch({
                                dayNumber: getCalendarDayNumberForMatch(activePanelMatch),
                                match: activePanelMatch,
                              });
                            }
                          }}
                          style={({ pressed }) => [
                            styles.versusCard,
                            {
                              flex: 0,
                              height: scale.s(54),
                              paddingHorizontal: scale.s(5),
                            },
                            activePanelStatus === 'live' && styles.versusCardLive,
                            postMatchConferenceMatch && styles.versusCardPlayed,
                            pressed && styles.pressedSoft,
                          ]}
                          testID="home-next-match-card">
                          <TeamBlock
                            crestUrl={activePanelMatch?.homeCrestUrl ?? clubCrestUrl}
                            name={activePanelMatch?.homeClubName ?? clubName}
                            scale={scale}
                          />
                          <View style={styles.matchCenter}>
                            <AppText style={textStyle(scale, 17, styles.versus)}>
                              {activePanelStatus === 'played' ? formatMatchScore(activePanelMatch ?? {}) : 'VS'}
                            </AppText>
                            <AppText numberOfLines={1} style={textStyle(scale, 7, styles.matchupText)}>
                              {activePanelMatch
                                ? `${activePanelMatch.homeClubName} - ${activePanelMatch.awayClubName}`
                                : `${clubName} - Alger United`}
                            </AppText>
                            <AppText style={textStyle(scale, 8, styles.matchMeta)}>
                              {activePanelMatch
                                ? formatHomeMatchStage(activePanelMatch)
                                : `Journée ${mySeason?.currentMatchday ?? 1}`}
                            </AppText>
                            <AppText
                              numberOfLines={1}
                              style={textStyle(scale, 7, styles.matchMeta)}
                              testID="home-next-match-date-time">
                              {nextMatchDateTime}
                            </AppText>
                          </View>
                          <TeamBlock
                            away
                            crestUrl={activePanelMatch?.awayCrestUrl}
                            name={activePanelMatch?.awayClubName ?? 'Alger United'}
                            scale={scale}
                          />
                        </Pressable>
                      </View>
                    )}

                    <View style={[styles.matchActions, { gap: scale.s(5) }]} testID="home-next-match-actions">
                      <ActionButton
                        disabled={!canOpenMatchDay}
                        icon={activePanelStatus === 'live' ? Activity : CirclePlay}
                        label={primaryMatchActionLabel}
                        onPress={() => router.push('/match')}
                        primary
                        scale={scale}
                      />
                      <ActionButton
                        icon={ChartNoAxesCombined}
                        label="Classement"
                        onPress={() => router.push('/standings')}
                        scale={scale}
                      />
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
                        <Pressable
                          accessibilityLabel={`Ouvrir fiche club ${row.clubName}`}
                          accessibilityRole={row.clubId ? 'button' : undefined}
                          disabled={!row.clubId}
                          key={`${row.position}-${row.clubName}`}
                          onPress={() => {
                            if (row.clubId) {
                              router.push(`/club/profile/${row.clubId}` as never);
                            }
                          }}
                          style={[
                            styles.tableRow,
                            { minHeight: scale.s(12), paddingHorizontal: scale.s(4) },
                            row.isPromotionZone && styles.tableRowPromotion,
                            row.isRelegationZone && styles.tableRowRelegation,
                            row.isCurrent && styles.tableRowCurrent,
                          ]}>
                          <AppText style={textStyle(scale, 8, [styles.tablePos, row.isCurrent && styles.currentText])}>
                            {row.position}
                          </AppText>
                          <View style={styles.tableClubCell}>
                            <ClubAssetImage
                              fallback={<Shield color={row.isCurrent ? '#061421' : '#EAF3FF'} size={scale.s(7)} strokeWidth={2.4} />}
                              size={scale.s(10)}
                              style={styles.tableClubCrest}
                              url={row.crestUrl}
                            />
                            <AppText numberOfLines={1} style={textStyle(scale, 8, [styles.tableClub, row.isCurrent && styles.currentText])}>
                              {row.clubName}
                            </AppText>
                          </View>
                          <AppText style={textStyle(scale, 8, styles.tablePts)}>{row.points}</AppText>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </HudPanel>

                  <HudPanel scale={scale} style={[styles.formPanel, { flex: 0, height: scale.s(24), paddingVertical: scale.s(3) }]}>
                    <View style={[styles.panelTitleGroup, { gap: scale.s(5) }]}>
                      <Activity color="#EAF3FF" size={scale.s(10)} strokeWidth={2.5} />
                      <AppText style={textStyle(scale, 10, styles.panelTitle)}>Forme récente</AppText>
                    </View>
                    {recentForm.length > 0 ? (
                      recentForm.map((result, index) => (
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
                      ))
                    ) : (
                      <AppText style={textStyle(scale, 8, styles.mutedText)}>Aucun match joué</AppText>
                    )}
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
                      <PanelTitle icon={CalendarDays} scale={scale} tag={clubName} title="Calendrier équipe" />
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
                              <CalendarMatchRow
                                key={item.match.id}
                                isHighlighted={item.match.id === activePanelMatch?.id}
                                item={item}
                                nowMs={nowMs}
                                onOpen={() => setSelectedMatch({ dayNumber: item.dayNumber, match: item.match })}
                                scale={scale}
                              />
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
                      {newsRows.length > 0 ? (
                        <ScrollView
                          nestedScrollEnabled
                          showsVerticalScrollIndicator={false}
                          style={styles.newsScroll}
                          testID="home-news-scroll">
                          {newsRows.map((item) => {
                            const Icon = item.icon;
                            return (
                              <Pressable
                                accessibilityLabel={`Ouvrir article ${item.text}`}
                                accessibilityRole="button"
                                key={item.article.id}
                                onPress={() => setSelectedArticle(item.article)}
                                style={({ pressed }) => [
                                  styles.newsRow,
                                  { gap: scale.s(4), minHeight: scale.s(17), paddingHorizontal: scale.s(5) },
                                  pressed && styles.pressedSoft,
                                ]}>
                                <View style={[styles.newsIcon, { height: scale.s(15), width: scale.s(15) }]}>
                                  <Icon color="#8DFF1A" size={scale.s(9)} strokeWidth={2.5} />
                                </View>
                                <AppText numberOfLines={1} style={textStyle(scale, 7, styles.newsText)}>
                                  {item.text}
                                </AppText>
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                      ) : (
                        <AppText style={textStyle(scale, 8, styles.mutedText)}>Aucune actualité.</AppText>
                      )}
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

          {(isRefetching || isSeasonRefetching || isTacticRefetching || isNewsRefetching || isFacilitiesRefetching) && (
            <AppText style={textStyle(scale, 9, styles.syncText)}>Synchronisation...</AppText>
          )}
        </View>
      </View>
      <ArticleModal article={selectedArticle} onClose={() => setSelectedArticle(null)} scale={scale} />
      <MatchDetailsModal
        divisionName={divisionName}
        match={selectedMatch?.match ?? null}
        onClose={() => setSelectedMatch(null)}
        scale={scale}
      />
    </ImageBackground>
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

function BoostBalanceStrip({ balances, scale }: { balances: BoostBalance[]; scale: GameScale }) {
  const balanceByType = new Map(balances.map((balance) => [balance.type, balance]));

  return (
    <View testID="home-boost-balances" style={[styles.boostBalanceStrip, { gap: scale.s(3) }]}>
      {homeBoostPresentation.map((boost) => (
        <BoostBalancePill
          balance={balanceByType.get(boost.type)?.balance ?? 0}
          image={boost.image}
          key={boost.type}
          label={boost.label}
          pending={balanceByType.get(boost.type)?.pending ?? 0}
          scale={scale}
          type={boost.type}
        />
      ))}
    </View>
  );
}

function BoostBalancePill({
  balance,
  image,
  label,
  pending,
  scale,
  type,
}: {
  balance: number;
  image: ImageSourcePropType;
  label: string;
  pending: number;
  scale: GameScale;
  type: FacilityBoostType;
}) {
  return (
    <View
      accessibilityLabel={`${label}: ${balance}`}
      style={[styles.boostBalancePill, { minHeight: scale.s(26), minWidth: scale.s(34), paddingHorizontal: scale.s(4) }]}>
      <Image
        resizeMode="contain"
        source={image}
        style={[styles.boostIconImage, { height: scale.s(15), width: scale.s(15) }]}
        testID={`home-boost-icon-${type}`}
      />
      <AppText style={textStyle(scale, 9, styles.boostBalanceValue)}>{balance}</AppText>
      {pending > 0 ? (
        <AppText
          testID={`home-boost-pending-${type}`}
          style={textStyle(scale, 6, styles.boostPendingValue)}>
          +{pending}
        </AppText>
      ) : null}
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

function TeamBlock({
  away = false,
  crestUrl,
  name,
  scale,
}: {
  away?: boolean;
  crestUrl?: string | null;
  name: string;
  scale: GameScale;
}) {
  return (
    <View style={[styles.teamBlock, { gap: scale.s(3) }]}>
      <ClubAssetImage
        fallback={away ? (
          <Shield color="#FFFFFF" size={scale.s(13)} strokeWidth={2.5} />
        ) : (
          <AppText style={textStyle(scale, 8, styles.miniCrestText)}>{name.slice(0, 2)}</AppText>
        )}
        size={scale.s(30)}
        style={[away ? styles.miniCrestAway : styles.miniCrest, { width: scale.s(27) }]}
        url={crestUrl}
      />
      <AppText numberOfLines={1} style={textStyle(scale, 7, styles.teamName)}>
        {name}
      </AppText>
    </View>
  );
}

function ActionButton({
  disabled,
  icon: Icon,
  label,
  onPress,
  primary = false,
  scale,
}: {
  disabled?: boolean;
  icon: DashboardIcon;
  label: string;
  onPress?: () => void;
  primary?: boolean;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress ?? (() => router.push('/match'))}
      style={({ pressed }) => [
        primary ? styles.primaryAction : styles.secondaryAction,
        { gap: scale.s(3), height: scale.s(19), minHeight: scale.s(19), paddingHorizontal: scale.s(4) },
        disabled && styles.disabledAction,
        pressed && styles.pressed,
      ]}>
      <Icon color="#FFFFFF" size={scale.s(9)} strokeWidth={2.5} />
      <AppText
        adjustsFontSizeToFit
        minimumFontScale={0.68}
        numberOfLines={1}
        style={textStyle(scale, 7, primary ? styles.primaryActionText : styles.secondaryActionText)}>
        {label}
      </AppText>
    </Pressable>
  );
}

function ArticleModal({
  article,
  onClose,
  scale,
}: {
  article: LeagueNewsArticle | null;
  onClose: () => void;
  scale: GameScale;
}) {
  return (
    <Modal animationType="fade" transparent visible={Boolean(article)} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        {article ? (
          <View testID="home-article-modal" style={[styles.modalCard, { maxWidth: scale.s(430), padding: scale.s(10) }]}>
            <View style={styles.modalHeader}>
              <View style={[styles.panelTitleGroup, { gap: scale.s(6) }]}>
                <Newspaper color="#8DFF1A" size={scale.s(15)} strokeWidth={2.5} />
                <View>
                  <AppText style={textStyle(scale, 13, styles.modalTitle)}>Article El Heddaf</AppText>
                  <AppText style={textStyle(scale, 8, styles.modalSubtitle)}>
                    {article.source} • {formatArticleDate(article.createdAt)}
                  </AppText>
                </View>
              </View>
              <Pressable accessibilityLabel="Fermer article" accessibilityRole="button" onPress={onClose} style={styles.modalCloseButton}>
                <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.6} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalScroll}>
              <AppText style={textStyle(scale, 14, styles.modalArticleTitle)}>{article.title}</AppText>
              <AppText style={textStyle(scale, 9, styles.modalArticleSummary)}>{article.summary}</AppText>
              <AppText style={textStyle(scale, 10, styles.modalArticleBody)}>{article.body}</AppText>
            </ScrollView>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function MatchSheetModal({
  dayNumber,
  divisionName,
  match,
  onClose,
  scale,
  stadiumName,
}: {
  dayNumber: number;
  divisionName: string;
  match: ScheduledMatch | null;
  onClose: () => void;
  scale: GameScale;
  stadiumName: string;
}) {
  const played = match ? isMatchPlayed(match) : false;
  const openClubProfile = (clubId?: string | null) => {
    if (!clubId) {
      return;
    }

    onClose();
    router.push(`/club/profile/${clubId}` as never);
  };

  return (
    <Modal animationType="fade" transparent visible={Boolean(match)} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        {match ? (
          <View testID="home-match-modal" style={[styles.matchSheetModal, { padding: scale.s(9) }]}>
            <View style={[styles.matchSheetTopbar, { marginBottom: scale.s(7) }]}>
              <View>
                <AppText style={textStyle(scale, 13, styles.modalTitle)}>Fiche de match</AppText>
                <AppText numberOfLines={1} style={textStyle(scale, 8, styles.modalSubtitle)}>
                  {getHomeCompetitionLabel(match, divisionName)}
                </AppText>
              </View>
              <Pressable accessibilityLabel="Fermer fiche match" accessibilityRole="button" onPress={onClose} style={styles.modalCloseButton}>
                <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.6} />
              </Pressable>
            </View>

            <View style={[styles.matchSheetHero, { gap: scale.s(8), padding: scale.s(8) }]}>
              <MatchSheetTeam
                clubId={match.homeClubId}
                managerName={match.homeManagerName}
                crestUrl={match.homeCrestUrl}
                name={match.homeClubName}
                onOpenClub={openClubProfile}
                overall={match.homeTeamOverall}
                scale={scale}
              />
              <View style={styles.matchSheetScoreColumn}>
                <View style={[styles.matchSheetScorePill, { paddingHorizontal: scale.s(12), paddingVertical: scale.s(5) }]}>
                  <AppText style={textStyle(scale, played ? 18 : 15, styles.matchSheetScoreText)}>
                    {formatHomeMatchScore(match)}
                  </AppText>
                </View>
                <AppText style={textStyle(scale, 7, styles.matchSheetStatus)}>{played ? 'Terminé' : 'Avant-match'}</AppText>
              </View>
              <MatchSheetTeam
                align="right"
                clubId={match.awayClubId}
                managerName={match.awayManagerName}
                crestUrl={match.awayCrestUrl}
                name={match.awayClubName}
                onOpenClub={openClubProfile}
                overall={match.awayTeamOverall}
                scale={scale}
              />
            </View>

            <View style={[styles.modalMetaGrid, { gap: scale.s(5), marginTop: scale.s(7) }]}>
              <MetaBox label="Rencontre" scale={scale} value={`${match.homeClubName} - ${match.awayClubName}`} />
              <MetaBox label={match.competitionType === 'CHAMPIONSHIP' ? 'Journée' : match.competitionType === 'FRIENDLY' ? 'Type' : 'Tour'} scale={scale} value={formatHomeMatchStage(match)} />
              <MetaBox label="Date" scale={scale} value={formatCalendarDate(dayNumber, match.scheduledAt)} />
              <MetaBox label="Heure" scale={scale} value={formatCalendarTime(dayNumber, match.scheduledAt)} />
              <MetaBox label="Stade" scale={scale} value={stadiumName} />
              <MetaBox label="Statut" scale={scale} value={played ? 'Match joué' : 'Programmé'} />
            </View>

            <ScrollView
              contentContainerStyle={{ gap: scale.s(7), paddingTop: scale.s(7) }}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              style={styles.matchSheetScroll}>
              <View style={styles.matchSheetSection}>
                <View style={[styles.panelTitleGroup, { gap: scale.s(5), marginBottom: scale.s(5) }]}>
                  <Activity color="#8DFF1A" size={scale.s(11)} strokeWidth={2.5} />
                  <AppText style={textStyle(scale, 10, styles.panelTitle)}>Statistiques</AppText>
                </View>
                {match.stats ? (
                  <View style={styles.matchSheetStatsGrid}>
                    <MatchStatPill away={match.stats.away.possession} home={match.stats.home.possession} label="Possession" scale={scale} suffix="%" />
                    <MatchStatPill away={match.stats.away.shots} home={match.stats.home.shots} label="Tirs" scale={scale} />
                    <MatchStatPill away={match.stats.away.shotsOnTarget} home={match.stats.home.shotsOnTarget} label="Cadrés" scale={scale} />
                    <MatchStatPill away={match.stats.away.xG} home={match.stats.home.xG} label="xG" scale={scale} />
                  </View>
                ) : (
                  <AppText style={textStyle(scale, 8, styles.mutedText)}>Les statistiques seront disponibles après la simulation.</AppText>
                )}
              </View>

              <View style={styles.matchSheetSection}>
                <View style={[styles.panelTitleGroup, { gap: scale.s(5), marginBottom: scale.s(5) }]}>
                  <Users color="#8DFF1A" size={scale.s(11)} strokeWidth={2.5} />
                  <AppText style={textStyle(scale, 10, styles.panelTitle)}>Compositions probables</AppText>
                </View>
                <View style={[styles.matchSheetLineups, { gap: scale.s(6) }]}>
                  <MatchLineupPreview players={match.homeStarters} scale={scale} teamName={match.homeClubName} />
                  <MatchLineupPreview players={match.awayStarters} scale={scale} teamName={match.awayClubName} />
                </View>
              </View>

              <View style={styles.matchSheetSection}>
                <View style={[styles.panelTitleGroup, { gap: scale.s(5), marginBottom: scale.s(5) }]}>
                  <Newspaper color="#8DFF1A" size={scale.s(11)} strokeWidth={2.5} />
                  <AppText style={textStyle(scale, 10, styles.panelTitle)}>Résumé</AppText>
                </View>
                {match.summaryEvents.length > 0 ? (
                  match.summaryEvents.slice(0, 5).map((event, index) => (
                    <AppText key={`${match.id}-summary-${event.minute}-${index}`} style={textStyle(scale, 8, styles.matchSheetSummaryText)}>
                      {event.minute}{"'"} {event.description}
                    </AppText>
                  ))
                ) : (
                  <AppText style={textStyle(scale, 8, styles.mutedText)}>Aucun fait de match enregistré pour le moment.</AppText>
                )}
              </View>
            </ScrollView>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function MatchSheetTeam({
  align = 'left',
  clubId,
  crestUrl,
  managerName,
  name,
  onOpenClub,
  overall,
  scale,
}: {
  align?: 'left' | 'right';
  clubId?: string | null;
  crestUrl?: string | null;
  managerName: string | null;
  name: string;
  onOpenClub?: (clubId: string) => void;
  overall: number;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityLabel={`Ouvrir fiche club ${name} depuis la fiche match`}
      accessibilityRole="button"
      disabled={!clubId}
      onPress={() => {
        if (clubId) {
          onOpenClub?.(clubId);
        }
      }}
      style={({ pressed }) => [
        styles.matchSheetTeam,
        align === 'right' && styles.matchSheetTeamRight,
        pressed && styles.pressed,
      ]}>
      <ClubAssetImage
        fallback={<Shield color="#8DFF1A" size={scale.s(15)} strokeWidth={2.5} />}
        size={scale.s(28)}
        style={styles.matchSheetCrest}
        url={crestUrl}
      />
      <View style={styles.matchSheetTeamText}>
        <AppText numberOfLines={1} style={textStyle(scale, 10, styles.matchSheetTeamName)}>
          {name}
        </AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.matchSheetManager)}>
          Manager : {managerName ?? 'Non défini'}
        </AppText>
        <AppText style={textStyle(scale, 7, styles.matchSheetOverall)}>GEN {overall}</AppText>
      </View>
    </Pressable>
  );
}

function MatchStatPill({
  away,
  home,
  label,
  scale,
  suffix = '',
}: {
  away: number;
  home: number;
  label: string;
  scale: GameScale;
  suffix?: string;
}) {
  return (
    <View style={styles.matchStatPill}>
      <AppText style={textStyle(scale, 8, styles.matchStatValue)}>{home}{suffix}</AppText>
      <AppText style={textStyle(scale, 7, styles.matchStatLabel)}>{label}</AppText>
      <AppText style={textStyle(scale, 8, styles.matchStatValue)}>{away}{suffix}</AppText>
    </View>
  );
}

function MatchLineupPreview({
  players,
  scale,
  teamName,
}: {
  players: ScheduledMatch['homeStarters'];
  scale: GameScale;
  teamName: string;
}) {
  return (
    <View style={styles.matchLineupPreview}>
      <AppText numberOfLines={1} style={textStyle(scale, 8, styles.matchLineupTitle)}>
        {teamName}
      </AppText>
      {players.length > 0 ? (
        players.slice(0, 6).map((player) => (
          <View key={player.id} style={styles.matchLineupRow}>
            <AppText style={textStyle(scale, 7, styles.matchLineupNumber)}>{player.jerseyNumber ?? '-'}</AppText>
            <AppText numberOfLines={1} style={textStyle(scale, 7, styles.matchLineupName)}>{player.displayName}</AppText>
            <AppText style={textStyle(scale, 7, styles.matchLineupOverall)}>{player.overall}</AppText>
          </View>
        ))
      ) : (
        <AppText style={textStyle(scale, 8, styles.mutedText)}>Non publiée</AppText>
      )}
    </View>
  );
}

function isMatchPlayed(match: ScheduledMatch) {
  return match.status === 'PLAYED' && match.homeScore !== null && match.awayScore !== null;
}

function formatHomeMatchScore(match: ScheduledMatch) {
  return isMatchPlayed(match) ? `${match.homeScore} - ${match.awayScore}` : 'VS';
}

function getHomeCompetitionLabel(match: ScheduledMatch, divisionName: string) {
  if (match.competitionType === 'ALGERIA_CUP') return "Coupe d'Algérie";
  if (match.competitionType === 'REGIONAL_CUP') return 'Coupe Régionale';
  if (match.competitionType === 'SECTOR_CUP') return 'Coupe Sectorielle';
  if (match.competitionType === 'WILAYA_CUP') return 'Coupe Wilaya';
  if (match.competitionType === 'FRIENDLY') return 'Match Amical 🤝';
  return divisionName;
}

export function formatHomeMatchStage(match: ScheduledMatch) {
  if (match.competitionType === 'CHAMPIONSHIP') {
    return `Journée ${match.matchday}`;
  }
  if (match.competitionType === 'FRIENDLY') {
    return 'Amical';
  }

  return match.cupRoundName ?? `Tour ${match.cupRound ?? match.matchday}`;
}

function formatHomeCalendarBadgeLabel(match: ScheduledMatch, dayNumber: number) {
  return match.competitionType === 'FRIENDLY' ? 'Amical' : `Jour ${dayNumber}`;
}

function MetaBox({ label, scale, value }: { label: string; scale: GameScale; value: string }) {
  return (
    <View style={[styles.modalMetaBox, { minHeight: scale.s(34), padding: scale.s(6) }]}>
      <AppText style={textStyle(scale, 7, styles.modalMetaLabel)}>{label}</AppText>
      <AppText numberOfLines={2} style={textStyle(scale, 9, styles.modalMetaValue)}>
        {value}
      </AppText>
    </View>
  );
}

function formatArticleDate(createdAt: string) {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) {
    return 'Date inconnue';
  }

  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'long',
    timeZone: 'Africa/Algiers',
    year: 'numeric',
  }).format(date);
}

function CalendarMatchRow({
  isHighlighted,
  item,
  nowMs,
  onOpen,
  scale,
}: {
  isHighlighted: boolean;
  item: Extract<CalendarItem, { type: 'match' }>;
  nowMs: number;
  onOpen: () => void;
  scale: GameScale;
}) {
  const { match } = item;
  const matchDate = formatCalendarDate(item.dayNumber, match.scheduledAt);
  const matchTime = formatCalendarTime(item.dayNumber, match.scheduledAt);
  const isCupMatch = match.competitionType !== 'CHAMPIONSHIP' && match.competitionType !== 'FRIENDLY';
  const isFriendly = match.competitionType === 'FRIENDLY';
  const liveStatus = getMatchLiveStatus(match, nowMs);
  const statusLabel = getMatchStatusLabel(match, nowMs);

  return (
    <Pressable
      accessibilityLabel={`Ouvrir fiche calendrier ${match.homeClubName} - ${match.awayClubName}`}
      accessibilityRole="button"
      onPress={onOpen}
      testID={`home-calendar-match-${match.id}`}
      style={({ pressed }) => [
        styles.calendarRow,
        { gap: scale.s(4), minHeight: scale.s(27), paddingHorizontal: scale.s(5) },
        isCupMatch && styles.calendarCupRow,
        isFriendly && styles.calendarFriendlyRow,
        isHighlighted && styles.calendarNextMatchRow,
        liveStatus === 'live' && styles.calendarLiveRow,
        liveStatus === 'played' && styles.calendarPlayedRow,
        pressed && styles.pressedSoft,
      ]}>
      <View
        style={[
          styles.calendarBadge,
          isCupMatch && styles.calendarCupBadge,
          isFriendly && styles.calendarFriendlyBadge,
          { minHeight: scale.s(20), width: scale.s(34) },
        ]}>
        <AppText
          adjustsFontSizeToFit
          minimumFontScale={0.76}
          numberOfLines={1}
          style={textStyle(scale, 6, styles.calendarBadgeText)}>
          {formatHomeCalendarBadgeLabel(match, item.dayNumber)}
        </AppText>
      </View>
      <View style={styles.calendarBody}>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.calendarTeams)}>
          {match.homeClubName} - {match.awayClubName}
        </AppText>
        <View style={styles.calendarMetaRow}>
          <AppText numberOfLines={1} style={textStyle(scale, 6, styles.calendarStatus)}>
            {matchDate}
          </AppText>
          <AppText numberOfLines={1} style={textStyle(scale, 6, styles.calendarTime)}>
            {matchTime}
          </AppText>
        </View>
        <View style={styles.calendarMetaRow}>
          <AppText numberOfLines={1} style={textStyle(scale, 6, styles.calendarStatus)}>
            {formatHomeMatchStage(match)}
          </AppText>
          <AppText numberOfLines={1} style={textStyle(scale, 6, styles.calendarStatusStrong)}>
            {statusLabel}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

function CalendarBreakRow({ item, scale }: { item: Extract<CalendarItem, { type: 'break' }>; scale: GameScale }) {
  const breakDate = formatCalendarDate(item.dayNumber);

  return (
    <View style={[styles.calendarRow, styles.calendarBreakRow, { gap: scale.s(4), minHeight: scale.s(24), paddingHorizontal: scale.s(5) }]}>
      <View style={[styles.calendarBadge, styles.calendarBreakBadge, { minHeight: scale.s(18), width: scale.s(34) }]}>
        <AppText style={textStyle(scale, 6, styles.calendarBadgeText)}>Jour {item.dayNumber}</AppText>
      </View>
      <View style={styles.calendarBody}>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.calendarTeams)}>
          Vacances
        </AppText>
        <View style={styles.calendarMetaRow}>
          <AppText numberOfLines={1} style={textStyle(scale, 6, styles.calendarStatus)}>
            {breakDate}
          </AppText>
          <AppText numberOfLines={1} style={textStyle(scale, 6, styles.calendarStatusStrong)}>
            Recrutement ouvert
          </AppText>
        </View>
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
  boostBalancePill: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.76)',
    borderColor: 'rgba(141,255,26,0.34)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 2,
    justifyContent: 'center',
    position: 'relative',
  },
  boostIconImage: {
    borderRadius: 4,
  },
  boostBalanceStrip: {
    flexDirection: 'row',
    flexShrink: 0,
  },
  boostBalanceValue: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  boostPendingValue: {
    color: '#FFE58A',
    fontWeight: '900',
    position: 'absolute',
    right: 3,
    top: 1,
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
  calendarCupBadge: {
    backgroundColor: 'rgba(168,85,247,0.2)',
    borderColor: 'rgba(168,85,247,0.72)',
  },
  calendarCupRow: {
    backgroundColor: 'rgba(168,85,247,0.16)',
    borderColor: 'rgba(168,85,247,0.58)',
  },
  calendarFriendlyBadge: {
    backgroundColor: 'rgba(75,192,106,0.2)',
    borderColor: 'rgba(75,192,106,0.7)',
  },
  calendarFriendlyRow: {
    backgroundColor: 'rgba(75,192,106,0.1)',
    borderColor: 'rgba(75,192,106,0.45)',
  },
  calendarLiveRow: {
    backgroundColor: 'rgba(255,193,7,0.2)',
    borderColor: 'rgba(255,193,7,0.82)',
  },
  calendarMetaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  calendarNextMatchRow: {
    backgroundColor: 'rgba(28,120,255,0.2)',
    borderColor: 'rgba(132,203,247,0.8)',
  },
  calendarPlayedRow: {
    backgroundColor: 'rgba(141,255,26,0.12)',
    borderColor: 'rgba(141,255,26,0.62)',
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
  calendarTime: {
    color: '#FFFFFF',
    fontWeight: '900',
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
    alignItems: 'center',
    flexDirection: 'row',
  },
  matchCenter: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  matchContent: {
    flex: 1,
    justifyContent: 'flex-end',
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
  modalArticleBody: {
    color: '#EAF3FF',
    fontWeight: '700',
  },
  modalArticleSummary: {
    color: '#B8FF36',
    fontWeight: '800',
    marginBottom: 8,
  },
  modalArticleTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    marginBottom: 6,
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(0,5,15,0.64)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: 'rgba(3,19,34,0.96)',
    borderColor: 'rgba(120,210,255,0.42)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    maxHeight: '82%',
    width: '100%',
  },
  modalCloseButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.9)',
    borderColor: 'rgba(232,243,255,0.35)',
    borderRadius: 999,
    borderWidth: 1,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  modalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalMetaBox: {
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(120,210,255,0.22)',
    borderRadius: 6,
    borderWidth: 1,
    flexBasis: '48%',
    flexGrow: 1,
  },
  modalMetaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  modalMetaLabel: {
    color: '#AFC7D8',
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  modalMetaValue: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  modalScroll: {
    maxHeight: 230,
  },
  modalSubtitle: {
    color: '#AFC7D8',
    fontWeight: '800',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  matchLineupName: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '800',
  },
  matchLineupNumber: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'center',
    width: 18,
  },
  matchLineupOverall: {
    color: '#F7D57A',
    fontWeight: '900',
    textAlign: 'right',
    width: 22,
  },
  matchLineupPreview: {
    backgroundColor: 'rgba(2,20,35,0.58)',
    borderColor: 'rgba(120,210,255,0.16)',
    borderRadius: 7,
    borderWidth: 1,
    flex: 1,
    minWidth: 0,
    padding: 5,
  },
  matchLineupRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(120,210,255,0.1)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 3,
    minHeight: 17,
  },
  matchLineupTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    marginBottom: 3,
  },
  matchSheetCrest: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.1)',
    borderColor: 'rgba(141,255,26,0.48)',
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
  },
  matchSheetHero: {
    alignItems: 'center',
    backgroundColor: 'rgba(1,12,23,0.84)',
    borderColor: 'rgba(141,255,26,0.28)',
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
  },
  matchSheetLineups: {
    flexDirection: 'row',
  },
  matchSheetManager: {
    color: '#AFC7D8',
    fontWeight: '800',
  },
  matchSheetModal: {
    backgroundColor: 'rgba(3,19,34,0.98)',
    borderColor: 'rgba(141,255,26,0.48)',
    borderRadius: 10,
    borderWidth: 1,
    maxHeight: '90%',
    width: '88%',
  },
  matchSheetOverall: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  matchSheetScore: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.09)',
    borderColor: 'rgba(141,255,26,0.24)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 3,
  },
  matchSheetStatus: {
    color: '#8DFF1A',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  matchSheetScoreColumn: {
    alignItems: 'center',
    width: 82,
  },
  matchSheetScorePill: {
    backgroundColor: 'rgba(141,255,26,0.14)',
    borderColor: '#8DFF1A',
    borderRadius: 999,
    borderWidth: 1,
  },
  matchSheetScoreText: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  matchSheetScroll: {
    maxHeight: 148,
  },
  matchSheetSection: {
    backgroundColor: 'rgba(8,30,50,0.5)',
    borderColor: 'rgba(120,210,255,0.14)',
    borderRadius: 8,
    borderWidth: 1,
    padding: 6,
  },
  matchSheetStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  matchSheetSummaryText: {
    color: '#EAF3FF',
    fontWeight: '800',
  },
  matchSheetTeam: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    minWidth: 0,
  },
  matchSheetTeamName: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  matchSheetTeamRight: {
    flexDirection: 'row-reverse',
  },
  matchSheetTeamText: {
    flex: 1,
    minWidth: 0,
  },
  matchSheetTeams: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  matchSheetTopbar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  matchStatLabel: {
    color: '#AFC7D8',
    flex: 1,
    fontWeight: '800',
    textAlign: 'center',
  },
  matchStatPill: {
    alignItems: 'center',
    backgroundColor: 'rgba(2,20,35,0.58)',
    borderColor: 'rgba(120,210,255,0.16)',
    borderRadius: 7,
    borderWidth: 1,
    flexBasis: '48%',
    flexDirection: 'row',
    flexGrow: 1,
    minHeight: 21,
    paddingHorizontal: 5,
  },
  matchStatValue: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
    width: 30,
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
  newsScroll: {
    flex: 1,
    minHeight: 0,
  },
  newsText: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '700',
  },
  nextMatchPanel: {
    minHeight: 0,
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
  disabledAction: {
    opacity: 0.48,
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
    flexShrink: 1,
    fontWeight: '900',
    textAlign: 'center',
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
    flexShrink: 1,
    fontWeight: '900',
    textAlign: 'center',
  },
  simulationResult: {
    backgroundColor: 'rgba(141,255,26,0.1)',
    borderColor: 'rgba(141,255,26,0.28)',
    borderRadius: 6,
    borderWidth: 1,
    gap: 1,
  },
  simulationScore: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'center',
  },
  simulationStats: {
    color: '#DDE8F4',
    fontWeight: '800',
    textAlign: 'center',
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
  tableClubCell: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    minWidth: 0,
  },
  tableClubCrest: {
    backgroundColor: 'rgba(234,243,255,0.08)',
    borderColor: 'rgba(234,243,255,0.18)',
    borderRadius: 4,
    borderWidth: 1,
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
  tableRowPromotion: {
    backgroundColor: 'rgba(42,183,79,0.13)',
    borderLeftColor: '#8DFF1A',
    borderLeftWidth: 2,
  },
  tableRowRelegation: {
    backgroundColor: 'rgba(255,77,61,0.13)',
    borderLeftColor: '#FF4D3D',
    borderLeftWidth: 2,
  },
  teamBlock: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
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
  versusCardLive: {
    backgroundColor: 'rgba(255,193,7,0.18)',
    borderColor: 'rgba(255,193,7,0.82)',
  },
  versusCardPlayed: {
    backgroundColor: 'rgba(141,255,26,0.13)',
    borderColor: 'rgba(141,255,26,0.72)',
  },
});
