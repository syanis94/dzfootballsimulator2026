import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  CalendarDays,
  ChevronDown,
  Menu,
  Shield,
  Square,
  Star,
  Trophy,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import * as ReactNative from 'react-native';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClubAssetImage } from '@/features/clubs/components/club-asset-image';
import { getMySeason, type MySeason } from '@/features/competitions/api/competitions-api';
import { getMatchLiveStatus, getMatchStatusLabel } from '@/features/matches/match-live-status';
import { useFixtureUpdatesSocket } from '@/features/news/api/news-realtime';
import { ManagerNotificationsButton } from '@/features/notifications/components/manager-notifications-button';
import { AppText } from '@/shared/components/app-text';
import { GameTopButton, GameTopControls } from '@/shared/components/game-top-controls';
import { formatHourLabel } from '@/shared/formatters/time-format';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');
const lastUpdatedLabel = "Aujourd'hui, 09:30";
const ALGERIA_TIME_ZONE = 'Africa/Algiers';

type Standing = MySeason['standings'][number];
type ScheduledMatch = MySeason['scheduledMatches'][number];
type SpotlightPlayer = ScheduledMatch['homeStarters'][number] & { clubId: string };
type CompetitionTabKey = 'ALGERIA_CUP' | 'CHAMPIONSHIP' | 'FRIENDLY' | 'REGIONAL_CUP' | 'SECTOR_CUP' | 'WILAYA_CUP';
type CupTabKey = 'assists' | 'bracket' | 'goals' | 'matches' | 'ratings' | 'redCards' | 'yellowCards';
type StatTone = 'green' | 'yellow' | 'red';
type StandingsTabKey = 'assists' | 'cards' | 'goals' | 'matches' | 'ratings' | 'table';
type TimelineEvent = {
  clubId: string | null;
  description: string;
  minute: number;
  type: string;
};

type LeaderRow = {
  clubName: string;
  playerName: string;
  value: string;
};

type LeaderCard = {
  icon: LucideIcon;
  key: Exclude<StandingsTabKey, 'matches' | 'table'> | 'motm';
  rows: LeaderRow[];
  title: string;
  tone: StatTone;
  valueHeader: string;
};

const standingsTabs: { key: StandingsTabKey; label: string }[] = [
  { key: 'table', label: 'Classement' },
  { key: 'goals', label: 'Meilleurs buteurs' },
  { key: 'assists', label: 'Meilleurs passeurs' },
  { key: 'cards', label: 'Cartons' },
  { key: 'ratings', label: 'Notes' },
  { key: 'matches', label: 'Rencontres' },
];

const championshipCompetitionTab = { key: 'CHAMPIONSHIP', label: 'Championnat' } as const;
const algeriaCupCompetitionTab = { key: 'ALGERIA_CUP', label: "Coupe d'Algérie" } as const;
const regionalCupCompetitionTab = { key: 'REGIONAL_CUP', label: 'Coupe Régionale' } as const;
const sectorCupCompetitionTab = { key: 'SECTOR_CUP', label: 'Coupe Sectorielle' } as const;
const wilayaCupCompetitionTab = { key: 'WILAYA_CUP', label: 'Coupe Wilaya' } as const;
const friendlyCompetitionTab = { key: 'FRIENDLY', label: 'Amicaux' } as const;

const cupTabs: { key: CupTabKey; label: string }[] = [
  { key: 'matches', label: 'Rencontres' },
  { key: 'bracket', label: 'Schéma coupe' },
  { key: 'goals', label: 'Meilleurs buteurs' },
  { key: 'assists', label: 'Meilleurs passeurs' },
  { key: 'yellowCards', label: 'Cartons jaunes' },
  { key: 'redCards', label: 'Cartons rouges' },
  { key: 'ratings', label: 'Notes' },
];

const fallbackClubNames = [
  'USM Alger',
  'CR Belouizdad',
  'MC Alger',
  'JS Kabylie',
  'ES Sétif',
  'CS Constantine',
  'MC Oran',
  'USM Khenchela',
  'ASO Chlef',
  'Paradou AC',
  'NC Magra',
  'US Biskra',
  'JSM Béjaïa',
  'MO Béjaïa',
  'WA Tlemcen',
];

const fallbackStandings = withFallbackFlags(
  fallbackClubNames.map((clubName, index) => ({
    clubId: `fallback-${index + 1}`,
    clubName,
    crestUrl: null,
    drawn: 0,
    goalDifference: 0,
    goalsAgainst: 0,
    goalsFor: 0,
    lost: 0,
    played: 0,
    points: 0,
    position: index + 1,
    won: 0,
  })),
);

function withFallbackFlags(
  rows: Omit<Standing, 'isCurrentUserClub' | 'isPromotionZone' | 'isRelegationZone'>[],
): Standing[] {
  return rows.map((row, index) => ({
    ...row,
    isCurrentUserClub: row.clubName === 'Bejaia FC',
    isPromotionZone: index < 3,
    isRelegationZone: index >= rows.length - 3,
  }));
}

function textStyle(scale: GameScale, size: number, extra?: StyleProp<TextStyle>) {
  return [{ fontSize: scale.fs(size), lineHeight: scale.fs(size + 3) }, extra];
}

export function StandingsScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeTab, setActiveTab] = useState<StandingsTabKey>('table');
  const [activeCompetition, setActiveCompetition] = useState<CompetitionTabKey>('CHAMPIONSHIP');
  const [activeCupTab, setActiveCupTab] = useState<CupTabKey>('matches');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const matchesScrollRef = useRef<ScrollView>(null);
  const matchdayOffsets = useRef<Record<number, number>>({});
  const { data, error, isLoading } = useQuery({
    queryKey: ['my-season'],
    queryFn: getMySeason,
  });
  const handleFixturesUpdated = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['my-season'] });
    queryClient.invalidateQueries({ queryKey: ['match-press-conference'] });
  }, [queryClient]);
  useFixtureUpdatesSocket(data?.division.id, handleFixturesUpdated);
  const standings = data?.standings.length ? data.standings : fallbackStandings;
  const divisionName = data?.division.name ?? 'Nationale 1';
  const seasonName = data?.season.name ?? 'Saison 2026';
  const matchday = data?.currentMatchday ?? standings[0]?.played ?? 18;
  const leaderCards = buildLeaderCards();
  const matches = data?.scheduledMatches ?? [];
  const availableCompetitionTabs = useMemo(
    () => buildCompetitionTabsForDivision(data?.division.level),
    [data?.division.level],
  );
  const filteredMatches = useMemo(
    () => matches.filter((match) => match.competitionType === activeCompetition),
    [activeCompetition, matches],
  );
  const matchGroups = useMemo(() => groupMatchesByMatchday(filteredMatches), [filteredMatches]);
  const selectedMatch = matches.find((match) => match.id === selectedMatchId) ?? null;
  const isFriendlyView = activeCompetition === 'FRIENDLY';
  const isCupView = activeCompetition !== 'CHAMPIONSHIP' && !isFriendlyView;
  const shouldAutoScrollMatches = isCupView ? activeCupTab === 'matches' : activeTab === 'matches';
  const activeLeader =
    isCupView || activeTab === 'table' || activeTab === 'matches'
      ? undefined
      : leaderCards.find((card) => card.key === activeTab);

  useEffect(() => {
    if (!availableCompetitionTabs.some((tab) => tab.key === activeCompetition)) {
      setActiveCompetition('CHAMPIONSHIP');
      setActiveCupTab('matches');
    }
  }, [activeCompetition, availableCompetitionTabs]);

  useEffect(() => {
    const intervalId = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!shouldAutoScrollMatches || matchGroups.length === 0) {
      return;
    }

    const targetMatchday = findTargetMatchday(matchGroups, matchday);
    const timeoutId = setTimeout(() => {
      matchesScrollRef.current?.scrollTo({
        animated: true,
        y: Math.max((matchdayOffsets.current[targetMatchday] ?? 0) - scale.s(4), 0),
      });
    }, 80);

    return () => clearTimeout(timeoutId);
  }, [matchGroups, matchday, scale, shouldAutoScrollMatches]);

  return (
    <ImageBackground
      testID="standings-background"
      resizeMode="cover"
      source={stadiumBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={['top','left','right']} style={styles.screen}>
        <View
          testID="standings-content"
          style={[
            styles.content,
            {
              gap: scale.s(5),
              paddingBottom: scale.s(48),
              paddingHorizontal: scale.sx(45),
              paddingTop: scale.sy(5),
            },
          ]}>
          <GameTopControls
            left={<GameTopButton icon={Menu} label="Menu principal" scale={scale} size={27} iconSize={14} />}
            right={<ManagerNotificationsButton iconSize={14} scale={scale} size={27} />}
            scale={scale}
            style={{ left: scale.sx(16), right: scale.sx(16), top: scale.sy(5) }}
          />

          <LogoTitle scale={scale} title="Classements" />

          <HudPanel scale={scale} style={[styles.leagueHeader, { height: scale.s(50), padding: scale.s(7) }]}>
            <View style={[styles.leagueCrest, { height: scale.s(34), width: scale.s(34) }]}>
              <AppText style={textStyle(scale, 14, styles.leagueCrestText)}>N1</AppText>
              <Shield color="#8DFF1A" size={scale.s(12)} strokeWidth={2.4} />
            </View>
            <View style={styles.leagueIdentity}>
              <AppText numberOfLines={1} style={textStyle(scale, 15, styles.leagueName)}>
                {divisionName}
              </AppText>
              <View style={[styles.metaLine, { gap: scale.s(5) }]}>
                <AppText style={textStyle(scale, 8, styles.leagueMeta)}>{seasonName}</AppText>
                <View style={styles.metaDot} />
                <AppText style={textStyle(scale, 8, styles.leagueMeta)}>Journée {matchday}</AppText>
              </View>
              <View style={[styles.metaLine, { gap: scale.s(5) }]}>
                <CalendarDays color="#EAF3FF" size={scale.s(8)} strokeWidth={2.4} />
                <AppText style={textStyle(scale, 7, styles.leagueMeta)}>
                  Dernière mise à jour : <AppText style={styles.greenText}>{lastUpdatedLabel}</AppText>
                </AppText>
              </View>
            </View>
            <View style={[styles.selector, { height: scale.s(27), width: scale.s(136) }]}>
              <AppText numberOfLines={1} style={textStyle(scale, 10, styles.selectorText)}>
                {divisionName}
              </AppText>
              <ChevronDown color="#EAF3FF" size={scale.s(11)} strokeWidth={2.5} />
            </View>
          </HudPanel>

          {isLoading ? (
            <HudPanel scale={scale} style={styles.statePanel}>
              <ActivityIndicator color="#8DFF1A" />
            </HudPanel>
          ) : error ? (
            <HudPanel scale={scale} style={styles.statePanel}>
              <AppText style={textStyle(scale, 11, styles.errorText)}>Impossible de charger le classement.</AppText>
            </HudPanel>
          ) : (
            <View testID="standings-main-grid" style={[styles.mainGrid, { gap: scale.s(5) }]}>
              <CompetitionTabs
                activeCompetition={activeCompetition}
                onChange={(nextCompetition) => {
                  setActiveCompetition(nextCompetition);
                  if (nextCompetition !== 'CHAMPIONSHIP') {
                    setActiveTab('matches');
                    setActiveCupTab('matches');
                  }
                }}
                scale={scale}
                tabs={availableCompetitionTabs}
              />

              {isCupView ? (
                <CupTabBar activeTab={activeCupTab} onChange={setActiveCupTab} scale={scale} />
              ) : (
                <TabBar activeTab={activeTab} onChange={setActiveTab} scale={scale} />
              )}

              <HudPanel scale={scale} style={[styles.tablePanel, { padding: scale.s(6) }]}>
                <PanelTitle
                  icon={isCupView || activeTab === 'matches' ? CalendarDays : activeLeader?.icon ?? Trophy}
                  scale={scale}
                  title={isCupView ? getCupTabLabel(activeCupTab) : activeTab === 'matches' ? 'Rencontres' : activeLeader?.title ?? 'Classement'}
                />
                {isCupView ? (
                  <CupOverview
                    activeTab={activeCupTab}
                    competition={activeCompetition}
                    groups={matchGroups}
                    matchday={matchday}
                    nowMs={nowMs}
                    onGroupLayout={(groupMatchday, event) => {
                      matchdayOffsets.current[groupMatchday] = event.nativeEvent.layout.y;
                    }}
                    onSelectMatch={setSelectedMatchId}
                    scale={scale}
                  />
                ) : activeTab === 'matches' ? (
                  <MatchesCalendar
                    competition={activeCompetition}
                    groups={matchGroups}
                    matchday={matchday}
                    nowMs={nowMs}
                    onGroupLayout={(groupMatchday, event) => {
                      matchdayOffsets.current[groupMatchday] = event.nativeEvent.layout.y;
                    }}
                    onSelectMatch={setSelectedMatchId}
                    scale={scale}
                    scrollRef={matchesScrollRef}
                  />
                ) : activeLeader ? (
                  <LeaderTable card={activeLeader} scale={scale} />
                ) : (
                  <StandingTable data={data} scale={scale} standings={standings} />
                )}
              </HudPanel>
              <MatchDetailsModal
                divisionName={divisionName}
                match={selectedMatch}
                onClose={() => setSelectedMatchId(null)}
                scale={scale}
              />
            </View>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function CupNotQualifiedState({ divisionName, scale }: { divisionName: string; scale: GameScale }) {
  return (
    <View testID="wilaya-cup-not-qualified" style={[styles.cupNotQualified, { gap: scale.s(7), padding: scale.s(12) }]}>
      <View style={[styles.cupNotQualifiedIcon, { height: scale.s(34), width: scale.s(34) }]}>
        <Shield color="#FFC107" size={scale.s(18)} strokeWidth={2.5} />
      </View>
      <View style={styles.cupNotQualifiedTextBlock}>
        <AppText style={textStyle(scale, 11, styles.cupNotQualifiedTitle)}>
          Vous n{"'"}êtes pas qualifié pour cette coupe cette saison.
        </AppText>
        <AppText style={textStyle(scale, 8, styles.cupNotQualifiedText)}>
          {divisionName} ne donne pas accès à cette coupe. Qualification réservée aux clubs de Nationale 1, Nationale 2 et Nationale 3.
        </AppText>
      </View>
    </View>
  );
}

function LogoTitle({ scale, title }: { scale: GameScale; title: string }) {
  return (
    <View style={[styles.logoArea, { height: scale.s(72) }]}>
      <View style={styles.logoRow}>
        <AppText style={textStyle(scale, 28, styles.logoMain)}>DZ</AppText>
        <View style={styles.logoTextBlock}>
          <AppText style={textStyle(scale, 12, styles.logoFootball)}>Football</AppText>
          <AppText style={textStyle(scale, 13, styles.logoYear)}>2026</AppText>
        </View>
      </View>
      <View style={[styles.pageTitleRow, { gap: scale.s(12), marginTop: scale.s(-2) }]}>
        <View style={[styles.titleLine, { width: scale.s(34) }]} />
        <AppText style={textStyle(scale, 20, styles.pageTitle)}>{title}</AppText>
        <View style={[styles.titleLine, { width: scale.s(34) }]} />
      </View>
    </View>
  );
}

function HudPanel({
  children,
  scale,
  style,
}: {
  children: React.ReactNode;
  scale: GameScale;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        styles.panel,
        {
          borderRadius: scale.s(6),
        },
        style,
      ]}>
      {children}
    </View>
  );
}

function PanelTitle({ icon: Icon, scale, title }: { icon: LucideIcon; scale: GameScale; title: string }) {
  return (
    <View style={[styles.panelTitleRow, { gap: scale.s(6), minHeight: scale.s(20) }]}>
      <Icon color="#EAF3FF" size={scale.s(14)} strokeWidth={2.4} />
      <AppText style={textStyle(scale, 11, styles.panelTitle)}>{title}</AppText>
    </View>
  );
}

function TabBar({
  activeTab,
  onChange,
  scale,
}: {
  activeTab: StandingsTabKey;
  onChange: (tab: StandingsTabKey) => void;
  scale: GameScale;
}) {
  return (
    <View testID="standings-tabs" style={[styles.tabsRow, { gap: scale.s(5) }]}>
      {standingsTabs.map((tab) => {
        const isActive = activeTab === tab.key;

        return (
          <Pressable
            key={tab.key}
            accessibilityLabel={tab.label}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => onChange(tab.key)}
            style={({ pressed }) => [
              styles.tabButton,
              {
                minHeight: scale.s(25),
                paddingHorizontal: scale.s(12),
              },
              isActive && styles.tabButtonActive,
              pressed && styles.pressed,
            ]}>
            <AppText numberOfLines={1} style={textStyle(scale, 9, [styles.tabText, isActive && styles.tabTextActive])}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function CompetitionTabs({
  activeCompetition,
  onChange,
  scale,
  tabs,
}: {
  activeCompetition: CompetitionTabKey;
  onChange: (competition: CompetitionTabKey) => void;
  scale: GameScale;
  tabs: Array<{ key: CompetitionTabKey; label: string }>;
}) {
  return (
    <View testID="competition-tabs" style={[styles.competitionTabsRow, { gap: scale.s(5) }]}>
      {tabs.map((tab) => {
        const isActive = activeCompetition === tab.key;

        return (
          <Pressable
            key={tab.key}
            accessibilityLabel={tab.label}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => onChange(tab.key)}
            style={({ pressed }) => [
              styles.competitionTabButton,
              {
                minHeight: scale.s(24),
                paddingHorizontal: scale.s(12),
              },
              isActive && styles.competitionTabButtonActive,
              tab.key !== 'CHAMPIONSHIP' && tab.key !== 'FRIENDLY' && isActive && styles.competitionTabButtonCup,
              tab.key === 'FRIENDLY' && isActive && styles.competitionTabButtonFriendly,
              pressed && styles.pressed,
            ]}>
            <AppText numberOfLines={1} style={textStyle(scale, 9, [styles.competitionTabText, isActive && styles.competitionTabTextActive])}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function CupTabBar({
  activeTab,
  onChange,
  scale,
}: {
  activeTab: CupTabKey;
  onChange: (tab: CupTabKey) => void;
  scale: GameScale;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.cupTabsScroll}
      contentContainerStyle={[styles.cupTabsContent, { gap: scale.s(5) }]}
      testID="cup-tabs">
      {cupTabs.map((tab) => {
        const isActive = activeTab === tab.key;

        return (
          <Pressable
            key={tab.key}
            accessibilityLabel={tab.label}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => onChange(tab.key)}
            style={({ pressed }) => [
              styles.cupTabButton,
              {
                minHeight: scale.s(25),
                paddingHorizontal: scale.s(12),
              },
              isActive && styles.cupTabButtonActive,
              pressed && styles.pressed,
            ]}>
            <AppText numberOfLines={1} style={textStyle(scale, 9, [styles.tabText, isActive && styles.cupTabTextActive])}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function StandingTable({
  data,
  scale,
  standings,
}: {
  data: MySeason | undefined;
  scale: GameScale;
  standings: Standing[];
}) {
  return (
    <View style={styles.tableWrap}>
      <StandingHeader scale={scale} />
      <ScrollView
        contentContainerStyle={styles.standingsScrollContent}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        style={styles.standingsScroll}
        testID="standings-table-scroll">
        {standings.map((standing, index) => (
          <StandingRow
            key={standing.clubId}
            highlighted={isHighlightedClub(standing, data)}
            scale={scale}
            standing={standing}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function StandingHeader({ scale }: { scale: GameScale }) {
  return (
    <View style={[styles.standingHeader, { height: scale.s(16), paddingHorizontal: scale.s(5) }]}>
      <AppText style={textStyle(scale, 6, styles.posCell)}>POS</AppText>
      <AppText style={textStyle(scale, 6, styles.clubCell)}>CLUB</AppText>
      <AppText style={textStyle(scale, 6, styles.tinyCell)}>J</AppText>
      <AppText style={textStyle(scale, 6, styles.tinyCell)}>G</AppText>
      <AppText style={textStyle(scale, 6, styles.tinyCell)}>N</AppText>
      <AppText style={textStyle(scale, 6, styles.tinyCell)}>P</AppText>
      <AppText style={textStyle(scale, 6, styles.tinyCell)}>BP</AppText>
      <AppText style={textStyle(scale, 6, styles.tinyCell)}>BC</AppText>
      <AppText style={textStyle(scale, 6, styles.diffCell)}>DIFF</AppText>
      <AppText style={textStyle(scale, 6, styles.ptsCell)}>PTS</AppText>
    </View>
  );
}

function LeaderTable({ card, scale }: { card: LeaderCard; scale: GameScale }) {
  const accentColor = card.tone === 'yellow' ? '#FFD43B' : card.tone === 'red' ? '#FF4D3D' : '#8DFF1A';

  return (
    <View style={styles.tableWrap}>
      <View style={[styles.leaderHeader, { height: scale.s(16), paddingHorizontal: scale.s(5) }]}>
        <AppText style={textStyle(scale, 6, styles.leaderPos)}>POS</AppText>
        <AppText style={textStyle(scale, 6, styles.leaderPlayer)}>JOUEUR</AppText>
        <AppText style={textStyle(scale, 6, styles.leaderClub)}>CLUB</AppText>
        <AppText style={textStyle(scale, 6, styles.leaderValue)}>{card.valueHeader}</AppText>
      </View>
      {card.rows.length === 0 ? (
        <View
          testID="standings-zero-stats"
          style={[styles.zeroStatsRow, { minHeight: scale.s(42), paddingHorizontal: scale.s(7) }]}>
          <AppText style={textStyle(scale, 9, styles.zeroStatsText)}>Aucune statistique enregistrée</AppText>
          <AppText style={textStyle(scale, 14, [styles.zeroStatsValue, { color: accentColor }])}>0</AppText>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.standingsScrollContent}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          style={styles.standingsScroll}
          testID="standings-table-scroll">
          {card.rows.map((row, index) => (
            <View
              key={`${card.title}-${row.playerName}-${index}`}
              style={[styles.leaderTableRow, { minHeight: scale.s(24), paddingHorizontal: scale.s(5) }]}>
              <AppText style={textStyle(scale, 9, styles.leaderPos)}>{index + 1}</AppText>
              <AppText numberOfLines={1} style={textStyle(scale, 9, styles.leaderPlayer)}>
                {row.playerName}
              </AppText>
              <View style={styles.leaderClub}>
                <Shield color="#EAF3FF" size={scale.s(11)} strokeWidth={2.1} />
                <AppText numberOfLines={1} style={textStyle(scale, 8, styles.leaderClubText)}>
                  {row.clubName}
                </AppText>
              </View>
              <AppText style={textStyle(scale, 10, [styles.leaderValue, { color: accentColor }])}>
                {row.value}
              </AppText>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function MatchesCalendar({
  competition,
  groups,
  matchday,
  nowMs,
  onGroupLayout,
  onSelectMatch,
  scale,
  scrollRef,
}: {
  competition: CompetitionTabKey;
  groups: { matchday: number; matches: ScheduledMatch[] }[];
  matchday: number;
  nowMs: number;
  onGroupLayout: (matchday: number, event: LayoutChangeEvent) => void;
  onSelectMatch: (matchId: string) => void;
  scale: GameScale;
  scrollRef: RefObject<ScrollView | null>;
}) {
  if (groups.length === 0) {
    return (
      <View style={styles.emptyCalendar}>
        <CalendarDays color="#8DFF1A" size={scale.s(20)} strokeWidth={2.4} />
        <AppText style={textStyle(scale, 10, styles.zeroStatsText)}>Aucune rencontre programmée</AppText>
      </View>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={[styles.matchesScrollContent, { paddingBottom: scale.s(10) }]}
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      style={styles.matchesScroll}
      testID="matches-calendar-scroll">
      {groups.map((group) => (
        <MatchdayGroup
          competition={competition}
          key={`matchday-${group.matchday}`}
          group={group}
          matchday={matchday}
          nowMs={nowMs}
          onGroupLayout={onGroupLayout}
          onSelectMatch={onSelectMatch}
          scale={scale}
        />
      ))}
    </ScrollView>
  );
}

function CupOverview({
  activeTab,
  competition,
  groups,
  matchday,
  nowMs,
  onGroupLayout,
  onSelectMatch,
  scale,
}: {
  activeTab: CupTabKey;
  competition: CompetitionTabKey;
  groups: { matchday: number; matches: ScheduledMatch[] }[];
  matchday: number;
  nowMs: number;
  onGroupLayout: (matchday: number, event: LayoutChangeEvent) => void;
  onSelectMatch: (matchId: string) => void;
  scale: GameScale;
}) {
  const cupMatches = groups.flatMap((group) => group.matches);
  const leaderCard = buildCupLeaderCard(activeTab);

  if (leaderCard) {
    return <LeaderTable card={leaderCard} scale={scale} />;
  }

  if (activeTab === 'bracket') {
    return <CupBracket matches={cupMatches} scale={scale} />;
  }

  if (groups.length === 0) {
    return (
      <View style={styles.emptyCalendar}>
        <CalendarDays color="#FFC107" size={scale.s(20)} strokeWidth={2.4} />
        <AppText style={textStyle(scale, 10, styles.zeroStatsText)}>Aucune rencontre programmée</AppText>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[styles.cupOverviewContent, { gap: scale.s(8), paddingBottom: scale.s(12), paddingTop: scale.s(3) }]}
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      style={styles.cupOverviewScroll}
      testID="wilaya-cup-overview-scroll">
      {groups.map((group) => (
        <MatchdayGroup
          competition={competition}
          key={`cup-matchday-${group.matchday}`}
          group={group}
          matchday={matchday}
          nowMs={nowMs}
          onGroupLayout={onGroupLayout}
          onSelectMatch={onSelectMatch}
          scale={scale}
        />
      ))}
    </ScrollView>
  );
}

function MatchdayGroup({
  competition,
  group,
  matchday,
  nowMs,
  onGroupLayout,
  onSelectMatch,
  scale,
}: {
  competition: CompetitionTabKey;
  group: { matchday: number; matches: ScheduledMatch[] };
  matchday: number;
  nowMs: number;
  onGroupLayout: (matchday: number, event: LayoutChangeEvent) => void;
  onSelectMatch: (matchId: string) => void;
  scale: GameScale;
}) {
  return (
    <View
      onLayout={(event) => onGroupLayout(group.matchday, event)}
      style={[styles.matchdayGroup, { gap: scale.s(6), marginBottom: scale.s(8), padding: scale.s(7) }]}>
      <View style={styles.matchdayTitleRow}>
        <View style={styles.matchdayTitleBlock}>
          <AppText style={textStyle(scale, 10, styles.matchdayTitle)}>
            {getMatchGroupTitle(group, competition)}
          </AppText>
          <AppText style={textStyle(scale, 7, styles.matchdayCount)}>{group.matches.length} rencontres</AppText>
        </View>
        <View style={styles.matchdayBadges}>
          {group.matchday === matchday && (
            <View style={[styles.currentMatchdayBadge, { paddingHorizontal: scale.s(7), paddingVertical: scale.s(2) }]}>
              <AppText style={textStyle(scale, 7, styles.currentMatchdayText)}>Journée actuelle</AppText>
            </View>
          )}
        </View>
      </View>
      <View testID={`matchday-grid-${group.matchday}`} style={[styles.matchdayGrid, { gap: scale.s(5) }]}>
        {group.matches.map((match) => (
          <FixtureCard key={match.id} match={match} nowMs={nowMs} onSelect={onSelectMatch} scale={scale} />
        ))}
      </View>
    </View>
  );
}

function CupSectionTitle({ scale, title }: { scale: GameScale; title: string }) {
  return (
    <View style={styles.cupSectionTitleRow}>
      <Trophy color="#FFC107" size={scale.s(12)} strokeWidth={2.4} />
      <AppText style={textStyle(scale, 10, styles.cupSectionTitle)}>{title}</AppText>
    </View>
  );
}

function CupBracket({ matches, scale }: { matches: ScheduledMatch[]; scale: GameScale }) {
  const rounds = groupCupMatchesByRound(matches);
  const userMatch = findCurrentUserCupMatch(matches);
  const nextUserMatch = userMatch
    ? matches
        .filter((match) => match.isCurrentUserMatch && Number(match.cupRound ?? 0) > Number(userMatch.cupRound ?? 0))
        .sort((left, right) => Number(left.cupRound ?? 0) - Number(right.cupRound ?? 0))[0]
    : null;

  return (
    <ScrollView
      contentContainerStyle={[styles.cupOverviewContent, { gap: scale.s(8), paddingBottom: scale.s(12), paddingTop: scale.s(3) }]}
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      style={styles.cupOverviewScroll}
      testID="cup-bracket-scroll">
      <View style={[styles.cupSection, { gap: scale.s(7), padding: scale.s(7) }]}>
        <CupSectionTitle scale={scale} title="Schéma coupe" />
        <View style={[styles.cupPathCard, { padding: scale.s(7) }]}>
          <AppText style={textStyle(scale, 8, styles.cupPathLabel)}>Si tu passes</AppText>
          <AppText numberOfLines={1} style={textStyle(scale, 10, styles.cupPathValue)}>
            {formatNextCupStep(userMatch, nextUserMatch)}
          </AppText>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={[styles.cupBracketGrid, { gap: scale.s(6) }]}>
            {rounds.map((round) => (
              <View key={`cup-round-${round.label}`} style={[styles.cupBracketRound, { gap: scale.s(5), width: scale.s(154) }]}>
                <AppText numberOfLines={1} style={textStyle(scale, 8, styles.cupBracketRoundTitle)}>
                  {round.label}
                </AppText>
                {round.matches.map((match) => (
                  <View
                    key={`bracket-${match.id}`}
                    style={[
                      styles.cupBracketMatch,
                      match.isCurrentUserMatch && styles.cupBracketMatchCurrent,
                      { padding: scale.s(5) },
                    ]}>
                    <AppText numberOfLines={1} style={textStyle(scale, 8, styles.cupBracketTeam)}>
                      {match.homeClubName}
                    </AppText>
                    <AppText numberOfLines={1} style={textStyle(scale, 8, styles.cupBracketTeam)}>
                      {match.awayClubName}
                    </AppText>
                    <AppText numberOfLines={1} style={textStyle(scale, 6, styles.cupBracketMeta)}>
                      {match.isCurrentUserMatch ? 'Ton match' : formatFixtureDate(match)}
                    </AppText>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </ScrollView>
  );
}

function buildCupLeaderCard(tab: CupTabKey): LeaderCard | null {
  switch (tab) {
    case 'goals':
      return {
        icon: Trophy,
        key: 'goals',
        rows: [],
        title: 'Meilleurs buteurs',
        tone: 'green',
        valueHeader: 'BUTS',
      };
    case 'assists':
      return {
        icon: Trophy,
        key: 'assists',
        rows: [],
        title: 'Meilleurs passeurs',
        tone: 'green',
        valueHeader: 'PASSES D.',
      };
    case 'yellowCards':
      return {
        icon: Square,
        key: 'cards',
        rows: [],
        title: 'Cartons jaunes',
        tone: 'yellow',
        valueHeader: 'CJ',
      };
    case 'redCards':
      return {
        icon: Square,
        key: 'cards',
        rows: [],
        title: 'Cartons rouges',
        tone: 'red',
        valueHeader: 'CR',
      };
    case 'ratings':
      return {
        icon: Star,
        key: 'ratings',
        rows: [],
        title: 'Notes',
        tone: 'green',
        valueHeader: 'NOTE',
      };
    default:
      return null;
  }
}

function FixtureCard({
  match,
  nowMs,
  onSelect,
  scale,
}: {
  match: ScheduledMatch;
  nowMs: number;
  onSelect: (matchId: string) => void;
  scale: GameScale;
}) {
  const played = isMatchPlayed(match);
  const isFriendlyMatch = match.competitionType === 'FRIENDLY';
  const isCupMatch = match.competitionType !== 'CHAMPIONSHIP' && !isFriendlyMatch;
  const liveStatus = getMatchLiveStatus(match, nowMs);
  const statusLabel = getMatchStatusLabel(match, nowMs);

  return (
    <Pressable
      accessibilityLabel={`Ouvrir ${match.homeClubName} contre ${match.awayClubName}`}
      accessibilityRole="button"
      onPress={() => onSelect(match.id)}
      testID={`${match.isCurrentUserMatch ? 'current-team-' : ''}fixture-${match.id}`}
      style={({ pressed }) => [
        styles.fixtureCard,
        {
          borderRadius: scale.s(6),
          minHeight: scale.s(74),
          padding: scale.s(6),
        },
        liveStatus === 'live' && styles.fixtureCardLive,
        liveStatus === 'played' && styles.fixtureCardPlayed,
        match.isCurrentUserMatch && !isCupMatch && styles.fixtureCardCurrent,
        match.isCurrentUserMatch && isCupMatch && styles.fixtureCardCup,
        match.isCurrentUserMatch && isFriendlyMatch && styles.fixtureCardFriendly,
        pressed && styles.pressed,
      ]}>
      <View style={styles.fixtureTopLine}>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.fixtureDateText)}>
          {formatFixtureDate(match)} - {getCompetitionShortLabel(match)}
        </AppText>
        <View
          testID={`fixture-status-${match.id}`}
          style={[
            styles.fixtureStatusBadge,
            { minWidth: scale.s(48) },
            liveStatus === 'played' ? styles.playedBadge : liveStatus === 'live' ? styles.liveBadge : styles.scheduledBadge,
          ]}>
          <AppText
            adjustsFontSizeToFit
            minimumFontScale={0.76}
            numberOfLines={1}
            style={textStyle(scale, 7, styles.fixtureStatusText)}>
            {liveStatus === 'played' ? 'Jouée' : liveStatus === 'live' ? 'En cours' : 'À venir'}
          </AppText>
        </View>
      </View>

      <View style={styles.fixtureTeamsBlock}>
        <View style={styles.fixtureTeamLine}>
          <ClubAssetImage
            fallback={<Shield color="#EAF3FF" size={scale.s(8)} strokeWidth={2.4} />}
            size={scale.s(13)}
            style={styles.fixtureTeamCrest}
            url={match.homeCrestUrl}
          />
          <AppText adjustsFontSizeToFit minimumFontScale={0.72} numberOfLines={1} style={textStyle(scale, 9, styles.fixtureClubName)}>
            {match.homeClubName}
          </AppText>
          <AppText style={textStyle(scale, 12, styles.fixtureTeamScore)}>
            {played ? match.homeScore : '-'}
          </AppText>
        </View>
        <View style={styles.fixtureTeamLine}>
          <ClubAssetImage
            fallback={<Shield color="#EAF3FF" size={scale.s(8)} strokeWidth={2.4} />}
            size={scale.s(13)}
            style={styles.fixtureTeamCrest}
            url={match.awayCrestUrl}
          />
          <AppText adjustsFontSizeToFit minimumFontScale={0.72} numberOfLines={1} style={textStyle(scale, 9, styles.fixtureClubName)}>
            {match.awayClubName}
          </AppText>
          <AppText style={textStyle(scale, 12, styles.fixtureTeamScore)}>
            {played ? match.awayScore : '-'}
          </AppText>
        </View>
      </View>

      <View style={styles.fixtureFooterLine}>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.fixtureMetaText)}>
          {match.homeManagerName ?? 'Manager non défini'}
        </AppText>
        <AppText style={textStyle(scale, 10, styles.fixtureScore)}>{statusLabel}</AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 7, [styles.fixtureMetaText, styles.fixtureAwayName])}>
          {match.awayManagerName ?? 'Manager non défini'}
        </AppText>
      </View>
    </Pressable>
  );
}

export function MatchDetailsModal({
  divisionName,
  match,
  onClose,
  scale,
}: {
  divisionName: string;
  match: ScheduledMatch | null;
  onClose: () => void;
  scale: GameScale;
}) {
  const modalWindow = ReactNative.useWindowDimensions();

  if (!match) {
    return null;
  }

  const played = isMatchPlayed(match);
  const homeEvents = getTeamTimelineEvents(match, match.homeClubId).slice(0, 2);
  const awayEvents = getTeamTimelineEvents(match, match.awayClubId).slice(0, 2);
  const spotlight = findSpotlightPlayer(match);
  const modalWidth = Math.min(720, Math.max(320, modalWindow.width - scale.s(112)));
  const backdropSize = { height: modalWindow.height, width: modalWindow.width };
  const openClubProfile = (clubId?: string | null) => {
    if (!clubId) {
      return;
    }

    onClose();
    router.push(`/club/profile/${clubId}` as never);
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      transparent
      visible>
      <View
        style={[styles.modalBackdrop, backdropSize]}
        testID="match-details-backdrop">
        <View
          style={[styles.matchModal, { padding: scale.s(7), width: modalWidth }]}
          testID="match-details-card">
          <View style={[styles.modalHeader, { marginBottom: scale.s(5) }]}>
            <View>
              <AppText style={textStyle(scale, 13, styles.modalTitle)}>Fiche rencontre</AppText>
              <AppText style={textStyle(scale, 8, styles.modalSubtitle)}>
                {getMatchStageLabel(match)} - {played ? 'Match joué' : 'Match à venir'}
              </AppText>
            </View>
            <Pressable
              accessibilityLabel="Fermer la fiche rencontre"
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.closeButton, { height: scale.s(25), width: scale.s(25) }, pressed && styles.pressed]}>
              <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.5} />
            </Pressable>
          </View>

          <View style={[styles.matchHero, { gap: scale.s(10), minHeight: scale.s(78), padding: scale.s(8) }]}>
            <TeamScorePanel
              clubId={match.homeClubId}
              crestUrl={match.homeCrestUrl}
              events={homeEvents}
              name={match.homeClubName}
              onOpenClub={openClubProfile}
              scale={scale}
            />
            <View style={styles.modalScoreBlock}>
              <AppText style={textStyle(scale, played ? 44 : 24, styles.modalScore)}>{formatMatchScore(match)}</AppText>
              <View style={[styles.scorePill, { minWidth: scale.s(112), paddingHorizontal: scale.s(10), paddingVertical: scale.s(2) }]}>
                <AppText
                  adjustsFontSizeToFit
                  minimumFontScale={0.74}
                  numberOfLines={1}
                  style={textStyle(scale, 9, styles.scorePillText)}
                  testID="match-details-kickoff-pill">
                  {played ? 'Terminé' : formatFixtureKickoffLabel(match)}
                </AppText>
              </View>
            </View>
            <TeamScorePanel
              align="right"
              clubId={match.awayClubId}
              crestUrl={match.awayCrestUrl}
              events={awayEvents}
              name={match.awayClubName}
              onOpenClub={openClubProfile}
              scale={scale}
            />
          </View>

          <View style={[styles.matchInfoRibbon, { gap: scale.s(5), marginTop: scale.s(5), padding: scale.s(6) }]}>
            <MatchInfoChip icon={Trophy} label="Compétition" scale={scale} value={getCompetitionLabel(match, divisionName)} />
            <MatchInfoChip icon={CalendarDays} label={match.competitionType === 'CHAMPIONSHIP' ? 'Journée' : match.competitionType === 'FRIENDLY' ? 'Type' : 'Tour'} scale={scale} value={getMatchStageValue(match)} />
            <MatchInfoChip icon={Shield} label="Stade" scale={scale} value={`Stade ${match.homeClubName}`} />
            <MatchInfoChip icon={Star} label="Arbitre" scale={scale} value="M. Benali" />
            <MatchInfoChip icon={Users} label="Affluence" scale={scale} value={played ? '18 420' : 'À venir'} />
            <MatchInfoChip icon={Users} label={`Manager ${match.homeClubName}`} scale={scale} value={match.homeManagerName ?? 'Non défini'} />
            <MatchInfoChip icon={Users} label={`Manager ${match.awayClubName}`} scale={scale} value={match.awayManagerName ?? 'Non défini'} />
          </View>

          <ScrollView
            contentContainerStyle={{ gap: scale.s(6), paddingBottom: scale.s(3), paddingTop: scale.s(6) }}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            style={styles.modalScroll}>
            <View style={[styles.matchSheetGrid, { gap: scale.s(5) }]}>
              <LineupColumn
                formation="4-3-3"
                players={match.homeStarters}
                scale={scale}
                teamName={match.homeClubName}
              />
              <LineupColumn
                formation="4-2-3-1"
                players={match.awayStarters}
                scale={scale}
                teamName={match.awayClubName}
              />
              <MatchStatsSection match={match} scale={scale} />
              <View style={[styles.rightMatchColumn, { gap: scale.s(5) }]}>
                {played ? <SpotlightPanel match={match} player={spotlight} scale={scale} /> : null}
                <TimelinePanel match={match} scale={scale} />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function MatchInfoChip({
  icon: Icon,
  label,
  scale,
  value,
}: {
  icon: LucideIcon;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={styles.matchInfoChip}>
      <Icon color="#8DFF1A" size={scale.s(10)} strokeWidth={2.4} />
      <View style={styles.matchInfoText}>
        <AppText numberOfLines={1} style={textStyle(scale, 6, styles.matchInfoLabel)}>{label}</AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 8, styles.matchInfoValue)}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

function TeamScorePanel({
  align = 'left',
  clubId,
  crestUrl,
  events,
  name,
  onOpenClub,
  scale,
}: {
  align?: 'left' | 'right';
  clubId?: string | null;
  crestUrl?: string | null;
  events: TimelineEvent[];
  name: string;
  onOpenClub?: (clubId: string) => void;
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
        styles.modalTeam,
        align === 'right' && styles.modalTeamRight,
        pressed && styles.pressed,
      ]}>
      <TeamCrest name={name} scale={scale} url={crestUrl} />
      <View style={[styles.modalTeamText, align === 'right' && styles.modalTeamTextRight]}>
        <AppText numberOfLines={1} style={textStyle(scale, 14, styles.modalTeamName)}>
          {name}
        </AppText>
        {events.length > 0 ? (
          events.map((event, index) => (
            <AppText
              key={`${event.minute}-${event.description}-${index}`}
              numberOfLines={1}
              style={textStyle(scale, 8, styles.heroEventText)}>
              <AppText style={styles.greenText}>{event.minute}{"'"}</AppText> {event.description}
            </AppText>
          ))
        ) : (
          <AppText numberOfLines={1} style={textStyle(scale, 8, styles.heroEventMuted)}>
            {align === 'right' ? 'À l’extérieur' : 'À domicile'}
          </AppText>
        )}
      </View>
    </Pressable>
  );
}

function TeamCrest({ name, scale, url }: { name: string; scale: GameScale; url?: string | null }) {
  return (
    <ClubAssetImage
      fallback={(
        <>
          <AppText numberOfLines={1} style={textStyle(scale, 14, styles.modalCrestMain)}>
            {getClubInitials(name)}
          </AppText>
          <Shield color="#EAF3FF" size={scale.s(13)} strokeWidth={2.4} />
        </>
      )}
      size={scale.s(54)}
      style={styles.modalTeamCrest}
      url={url}
    />
  );
}

function MatchStatsSection({ match, scale }: { match: ScheduledMatch; scale: GameScale }) {
  const rows = getMatchStatRows(match);

  return (
    <View style={[styles.modalSection, styles.statsPanel]}>
      <SectionHeading icon={Star} scale={scale} title="Statistiques du match" />
      {rows.length > 0 ? (
        <View style={styles.statsRows}>
          {rows.map((row) => (
            <View key={row.label} style={[styles.statRow, { minHeight: scale.s(18) }]}>
              <AppText style={textStyle(scale, 8, styles.statValue)}>{row.homeLabel}</AppText>
              <View style={styles.statBarsWrap}>
                <View style={styles.statBarTrack}>
                  <View style={[styles.statBarFill, { width: `${row.homePercent}%` }]} />
                </View>
                <AppText numberOfLines={1} style={textStyle(scale, 7, styles.statLabel)}>{row.label}</AppText>
                <View style={styles.statBarTrack}>
                  <View style={[styles.statBarFillMuted, { width: `${row.awayPercent}%` }]} />
                </View>
              </View>
              <AppText style={textStyle(scale, 8, styles.statValue)}>{row.awayLabel}</AppText>
            </View>
          ))}
        </View>
      ) : (
        <AppText style={textStyle(scale, 8, styles.fixtureMetaText)}>Statistiques disponibles après le match.</AppText>
      )}
    </View>
  );
}

function SectionHeading({ icon: Icon, scale, title }: { icon: LucideIcon; scale: GameScale; title: string }) {
  return (
    <View style={[styles.sectionHeading, { gap: scale.s(5), marginBottom: scale.s(5) }]}>
      <Icon color="#8DFF1A" size={scale.s(11)} strokeWidth={2.4} />
      <AppText style={textStyle(scale, 10, styles.sectionHeadingText)}>{title}</AppText>
    </View>
  );
}

function LineupColumn({
  formation,
  players,
  scale,
  teamName,
}: {
  formation: string;
  players: ScheduledMatch['homeStarters'];
  scale: GameScale;
  teamName: string;
}) {
  return (
    <View style={[styles.modalSection, styles.lineupColumn]}>
      <View style={styles.lineupTitleRow}>
        <AppText numberOfLines={1} style={textStyle(scale, 10, styles.lineupTeamName)}>
          Titulaires {teamName}
        </AppText>
        <AppText style={textStyle(scale, 9, styles.lineupFormation)}>{formation}</AppText>
      </View>
      {players.length > 0 ? (
        players.map((player) => (
          <View key={player.id} style={[styles.lineupRow, { minHeight: scale.s(18) }]}>
            <AppText style={textStyle(scale, 8, styles.lineupNumber)}>{player.jerseyNumber ?? '-'}</AppText>
            <AppText numberOfLines={1} style={textStyle(scale, 8, styles.lineupPlayer)}>
              {player.displayName}
            </AppText>
            <AppText style={textStyle(scale, 8, styles.lineupPosition)}>{formatPlayerPosition(player.position)}</AppText>
          </View>
        ))
      ) : (
        <AppText style={textStyle(scale, 8, styles.fixtureMetaText)}>Composition non publiée</AppText>
      )}
    </View>
  );
}

function SpotlightPanel({
  match,
  player,
  scale,
}: {
  match: ScheduledMatch;
  player: SpotlightPlayer | null;
  scale: GameScale;
}) {
  const teamName = player?.clubId === match.awayClubId ? match.awayClubName : match.homeClubName;

  return (
    <View style={[styles.modalSection, styles.spotlightPanel]}>
      <SectionHeading icon={Trophy} scale={scale} title="Homme du match" />
      {player ? (
        <View style={[styles.spotlightBody, { gap: scale.s(7) }]}>
          <View style={[styles.shirtCard, { height: scale.s(64), width: scale.s(72) }]}>
            <Shield color="#8DFF1A" size={scale.s(28)} strokeWidth={2.5} />
            <AppText style={textStyle(scale, 16, styles.shirtNumber)}>{player.jerseyNumber ?? '-'}</AppText>
          </View>
          <View style={styles.spotlightTextBlock}>
            <AppText numberOfLines={1} style={textStyle(scale, 12, styles.spotlightName)}>{player.displayName}</AppText>
            <View style={[styles.ratingPill, { paddingHorizontal: scale.s(10), paddingVertical: scale.s(2) }]}>
              <AppText style={textStyle(scale, 14, styles.ratingText)}>{formatPlayerRating(player.overall)}</AppText>
            </View>
            <AppText numberOfLines={1} style={textStyle(scale, 8, styles.spotlightMeta)}>
              {formatPlayerPosition(player.position)} - {teamName}
            </AppText>
          </View>
        </View>
      ) : (
        <AppText style={textStyle(scale, 8, styles.fixtureMetaText)}>Attribué après le match.</AppText>
      )}
    </View>
  );
}

function TimelinePanel({ match, scale }: { match: ScheduledMatch; scale: GameScale }) {
  const events = getTimelineEvents(match);

  return (
    <View style={[styles.modalSection, styles.timelinePanel]}>
      <SectionHeading icon={CalendarDays} scale={scale} title="Événements clés" />
      {events.length > 0 ? (
        <View style={styles.summaryList}>
          {events.map((event, index) => (
            <View key={`${event.minute}-${event.description}-${index}`} style={styles.timelineRow}>
              <AppText style={textStyle(scale, 8, styles.timelineMinute)}>{event.minute}{"'"}</AppText>
              <AppText numberOfLines={1} style={textStyle(scale, 8, styles.summaryText)}>{event.description}</AppText>
            </View>
          ))}
        </View>
      ) : (
        <AppText style={textStyle(scale, 8, styles.fixtureMetaText)}>
          Aucun fait de match enregistré pour le moment.
        </AppText>
      )}
    </View>
  );
}

function StandingRow({
  highlighted,
  scale,
  standing,
}: {
  highlighted: boolean;
  scale: GameScale;
  standing: Standing;
}) {
  return (
    <Pressable
      accessibilityLabel={`Ouvrir fiche club ${standing.clubName}`}
      accessibilityRole="button"
      onPress={() => router.push(`/club/profile/${standing.clubId}` as never)}
      style={({ pressed }) => [
        styles.standingRow,
        {
          borderRadius: highlighted ? scale.s(4) : 0,
          minHeight: scale.s(20),
          paddingHorizontal: scale.s(5),
        },
        standing.isPromotionZone && styles.standingRowPromotion,
        standing.isRelegationZone && styles.standingRowRelegation,
        highlighted && styles.standingRowActive,
        pressed && styles.pressed,
      ]}>
      <AppText style={textStyle(scale, 8, styles.posCell)}>{standing.position}</AppText>
      <View style={styles.clubCell}>
        <ClubAssetImage
          fallback={<Shield color={highlighted ? '#061823' : '#EAF3FF'} size={scale.s(9)} strokeWidth={2.3} />}
          size={scale.s(14)}
          style={styles.clubBadge}
          url={standing.crestUrl}
        />
        <AppText numberOfLines={1} style={textStyle(scale, 8, [styles.clubName, highlighted && styles.activeClubName])}>
          {standing.clubName}
        </AppText>
      </View>
      <AppText style={textStyle(scale, 7, styles.tinyCell)}>{standing.played}</AppText>
      <AppText style={textStyle(scale, 7, styles.tinyCell)}>{standing.won}</AppText>
      <AppText style={textStyle(scale, 7, styles.tinyCell)}>{standing.drawn}</AppText>
      <AppText style={textStyle(scale, 7, styles.tinyCell)}>{standing.lost}</AppText>
      <AppText style={textStyle(scale, 7, styles.tinyCell)}>{standing.goalsFor}</AppText>
      <AppText style={textStyle(scale, 7, styles.tinyCell)}>{standing.goalsAgainst}</AppText>
      <AppText style={textStyle(scale, 7, styles.diffCell)}>{formatDiff(standing.goalDifference)}</AppText>
      <AppText style={textStyle(scale, 10, styles.ptsCell)}>{standing.points}</AppText>
    </Pressable>
  );
}

function buildLeaderCards(): LeaderCard[] {
  return [
    {
      icon: Trophy,
      key: 'goals',
      rows: [],
      title: 'Meilleurs buteurs',
      tone: 'green',
      valueHeader: 'BUTS',
    },
    {
      icon: Trophy,
      key: 'assists',
      rows: [],
      title: 'Meilleurs passeurs',
      tone: 'green',
      valueHeader: 'PASSES D.',
    },
    {
      icon: Square,
      key: 'cards',
      rows: [],
      title: 'Cartons',
      tone: 'yellow',
      valueHeader: 'CJ',
    },
    {
      icon: Star,
      key: 'ratings',
      rows: [],
      title: 'Notes',
      tone: 'green',
      valueHeader: 'NOTE',
    },
    {
      icon: Trophy,
      key: 'motm',
      rows: [],
      title: 'Hommes du match',
      tone: 'green',
      valueHeader: 'HOM',
    },
  ];
}

function groupMatchesByMatchday(matches: ScheduledMatch[]) {
  const groups = new Map<number, ScheduledMatch[]>();
  for (const match of matches) {
    groups.set(match.matchday, [...(groups.get(match.matchday) ?? []), match]);
  }

  return Array.from(groups.entries())
    .sort(([leftMatchday], [rightMatchday]) => leftMatchday - rightMatchday)
    .map(([groupMatchday, groupMatches]) => ({
      matchday: groupMatchday,
      matches: groupMatches.slice().sort((left, right) => {
        if (left.isCurrentUserMatch !== right.isCurrentUserMatch) {
          return left.isCurrentUserMatch ? -1 : 1;
        }

        return left.homeClubName.localeCompare(right.homeClubName);
      }),
    }));
}

function groupCupMatchesByRound(matches: ScheduledMatch[]) {
  const rounds = new Map<number, ScheduledMatch[]>();
  for (const match of matches) {
    rounds.set(Number(match.cupRound ?? match.matchday), [...(rounds.get(Number(match.cupRound ?? match.matchday)) ?? []), match]);
  }

  return Array.from(rounds.entries())
    .sort(([leftRound], [rightRound]) => leftRound - rightRound)
    .map(([round, roundMatches]) => ({
      label: roundMatches[0]?.cupRoundName ?? `Tour ${round}`,
      matches: roundMatches.slice().sort((left, right) => {
        if (left.isCurrentUserMatch !== right.isCurrentUserMatch) {
          return left.isCurrentUserMatch ? -1 : 1;
        }

        return (left.scheduledAt ?? '').localeCompare(right.scheduledAt ?? '') || left.homeClubName.localeCompare(right.homeClubName);
      }),
    }));
}

function findCurrentUserCupMatch(matches: ScheduledMatch[]) {
  const userMatches = matches
    .filter((match) => match.isCurrentUserMatch)
    .sort((left, right) => {
      if (isMatchPlayed(left) !== isMatchPlayed(right)) {
        return isMatchPlayed(left) ? 1 : -1;
      }

      return Number(left.cupRound ?? left.matchday) - Number(right.cupRound ?? right.matchday);
    });

  return userMatches[0] ?? null;
}

function formatNextCupStep(currentMatch: ScheduledMatch | null, nextMatch: ScheduledMatch | null) {
  if (nextMatch) {
    const opponent =
      nextMatch.homeClubId === currentMatch?.homeClubId || nextMatch.homeClubId === currentMatch?.awayClubId
        ? nextMatch.awayClubName
        : nextMatch.homeClubName;

    return `${nextMatch.cupRoundName ?? 'Tour suivant'} contre ${opponent}`;
  }

  if (!currentMatch) {
    return 'Tirage après programmation';
  }

  const opponent = currentMatch.isCurrentUserMatch
    ? currentMatch.homeManagerName
      ? currentMatch.homeClubName
      : currentMatch.awayClubName
    : null;

  return opponent ? `Tirage suivant après qualification` : 'Tirage suivant après qualification';
}

function getCupTabLabel(tab: CupTabKey) {
  return cupTabs.find((item) => item.key === tab)?.label ?? 'Coupe';
}

function buildCompetitionTabsForDivision(level: MySeason['division']['level'] | null | undefined) {
  const cupCompetition = getCupCompetitionForDivision(level);
  const cupTab = cupCompetition ? getCompetitionTab(cupCompetition) : null;

  return [
    championshipCompetitionTab,
    ...(cupTab ? [cupTab] : []),
    friendlyCompetitionTab,
  ];
}

function getCupCompetitionForDivision(level: MySeason['division']['level'] | null | undefined): Exclude<CompetitionTabKey, 'CHAMPIONSHIP' | 'FRIENDLY'> | null {
  if (level === 'D1' || level === 'D2' || level === 'NATIONAL1' || level === 'NATIONAL2' || level === 'NATIONAL3') {
    return 'ALGERIA_CUP';
  }
  if (level === 'REGIONAL') {
    return 'REGIONAL_CUP';
  }
  if (level === 'SECTOR') return 'SECTOR_CUP';
  if (level === 'WILAYA') return 'WILAYA_CUP';

  return null;
}

function getCompetitionTab(competition: Exclude<CompetitionTabKey, 'CHAMPIONSHIP' | 'FRIENDLY'>) {
  if (competition === 'ALGERIA_CUP') return algeriaCupCompetitionTab;
  if (competition === 'REGIONAL_CUP') return regionalCupCompetitionTab;
  if (competition === 'SECTOR_CUP') return sectorCupCompetitionTab;
  return wilayaCupCompetitionTab;
}

function getMatchGroupTitle(group: { matchday: number; matches: ScheduledMatch[] }, competition: CompetitionTabKey) {
  if (competition === 'FRIENDLY') {
    return 'Matchs amicaux';
  }
  if (competition !== 'CHAMPIONSHIP') {
    return group.matches[0]?.cupRoundName ?? getCompetitionName(competition);
  }

  return `Journée ${group.matchday}`;
}

function findTargetMatchday(groups: { matchday: number }[], currentMatchday: number) {
  const exactMatchday = groups.find((group) => group.matchday === currentMatchday)?.matchday;
  if (exactMatchday) {
    return exactMatchday;
  }

  return groups.find((group) => group.matchday > currentMatchday)?.matchday ?? groups[groups.length - 1]?.matchday ?? currentMatchday;
}

function isMatchPlayed(match: ScheduledMatch) {
  return match.status === 'PLAYED' && match.homeScore !== null && match.awayScore !== null;
}

function formatMatchScore(match: ScheduledMatch) {
  return isMatchPlayed(match) ? `${match.homeScore} - ${match.awayScore}` : 'vs';
}

function getCompetitionLabel(match: ScheduledMatch, divisionName: string) {
  if (match.competitionType === 'ALGERIA_CUP') return "Coupe d'Algérie";
  if (match.competitionType === 'FRIENDLY') return 'Match amical';
  if (match.competitionType === 'REGIONAL_CUP') return 'Coupe Régionale';
  if (match.competitionType === 'SECTOR_CUP') return 'Coupe Sectorielle';
  if (match.competitionType === 'WILAYA_CUP') return 'Coupe Wilaya';
  return divisionName;
}

function getCompetitionShortLabel(match: ScheduledMatch) {
  if (match.competitionType === 'ALGERIA_CUP') return match.cupRoundName ?? "Coupe d'Algérie";
  if (match.competitionType === 'FRIENDLY') return 'Match amical';
  if (match.competitionType === 'REGIONAL_CUP') return match.cupRoundName ?? 'Coupe Régionale';
  if (match.competitionType === 'SECTOR_CUP') return match.cupRoundName ?? 'Coupe Sectorielle';
  if (match.competitionType === 'WILAYA_CUP') return match.cupRoundName ?? 'Coupe Wilaya';
  return `Journée ${match.matchday}`;
}

function getCompetitionName(competition: CompetitionTabKey) {
  if (competition === 'ALGERIA_CUP') return "Coupe d'Algérie";
  if (competition === 'FRIENDLY') return 'Amicaux';
  if (competition === 'REGIONAL_CUP') return 'Coupe Régionale';
  if (competition === 'SECTOR_CUP') return 'Coupe Sectorielle';
  if (competition === 'WILAYA_CUP') return 'Coupe Wilaya';
  return 'Championnat';
}

function getMatchStageLabel(match: ScheduledMatch) {
  if (match.competitionType === 'CHAMPIONSHIP') {
    return `Journée ${match.matchday}`;
  }
  if (match.competitionType === 'FRIENDLY') {
    return 'Match amical';
  }

  return `${getCompetitionShortLabel(match)} - ${getMatchStageValue(match)}`;
}

function getMatchStageValue(match: ScheduledMatch) {
  if (match.competitionType === 'FRIENDLY') {
    return 'Amical';
  }

  return match.cupRoundName ?? String(match.cupRound ?? match.matchday);
}

function formatFixtureDate(match: ScheduledMatch) {
  const day = formatFixtureDay(match);
  if (day === 'Date à définir') {
    return 'Date à définir';
  }

  return `${day}, ${formatFixtureTime(match)}`;
}

function formatFixtureDay(match: ScheduledMatch) {
  const date = getFixtureDate(match);
  if (!date) {
    return 'Date à définir';
  }

  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    timeZone: ALGERIA_TIME_ZONE,
  }).format(date);
}

function formatFixtureTime(match: ScheduledMatch) {
  const date = getFixtureDate(match);
  if (!date) {
    return '--:--';
  }

  return formatHourLabel(date, { timeZone: ALGERIA_TIME_ZONE });
}

function formatFixtureKickoffLabel(match: ScheduledMatch) {
  const day = formatFixtureDay(match);
  const time = formatFixtureTime(match);

  if (day === 'Date à définir') {
    return day;
  }
  if (time === '--:--') {
    return day;
  }

  return `${day} • ${time}`;
}

function getFixtureDate(match: ScheduledMatch) {
  const value = match.playedAt ?? match.scheduledAt;
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function getMatchStatRows(match: ScheduledMatch) {
  if (!match.stats) {
    return [];
  }

  const rows = [
    ['Possession', match.stats.home.possession, match.stats.away.possession, '%'],
    ['Tirs', match.stats.home.shots, match.stats.away.shots, ''],
    ['Tirs cadrés', match.stats.home.shotsOnTarget, match.stats.away.shotsOnTarget, ''],
    ['Fautes', match.stats.home.fouls, match.stats.away.fouls, ''],
    ['Cartons jaunes', match.stats.home.yellowCards, match.stats.away.yellowCards, ''],
    ['Cartons rouges', match.stats.home.redCards, match.stats.away.redCards, ''],
    ['xG', match.stats.home.xG, match.stats.away.xG, ''],
  ] as const;

  return rows.map(([label, homeValue, awayValue, suffix]) => {
    const total = Math.max(Number(homeValue) + Number(awayValue), 1);
    const homePercent = Math.max(6, Math.round((Number(homeValue) / total) * 100));
    const awayPercent = Math.max(6, Math.round((Number(awayValue) / total) * 100));

    return {
      awayLabel: formatStatValue(awayValue, suffix),
      awayPercent,
      homeLabel: formatStatValue(homeValue, suffix),
      homePercent,
      label,
    };
  });
}

function formatStatValue(value: number, suffix: string) {
  const formatted = Number.isInteger(value) ? String(value) : value.toFixed(2).replace('.', ',');

  return `${formatted}${suffix}`;
}

function getTimelineEvents(match: ScheduledMatch): TimelineEvent[] {
  const summaryEvents = match.summaryEvents.map((event) => ({
    clubId: event.clubId ?? null,
    description: event.description,
    minute: event.minute,
    type: event.type,
  }));
  const substitutions = match.substitutions.map((substitution) => ({
    clubId: substitution.clubId ?? null,
    description: `Remplacement - ${substitution.playerInName} remplace ${substitution.playerOutName}`,
    minute: substitution.minute,
    type: 'SUBSTITUTION',
  }));

  return [...summaryEvents, ...substitutions].sort((left, right) => left.minute - right.minute);
}

function getTeamTimelineEvents(match: ScheduledMatch, clubId: string) {
  return getTimelineEvents(match).filter((event) => event.clubId === clubId);
}

function findSpotlightPlayer(match: ScheduledMatch): SpotlightPlayer | null {
  const players: SpotlightPlayer[] = [
    ...match.homeStarters.map((player) => ({ ...player, clubId: match.homeClubId })),
    ...match.awayStarters.map((player) => ({ ...player, clubId: match.awayClubId })),
  ];

  return players.sort((left, right) => right.overall - left.overall)[0] ?? null;
}

function formatPlayerRating(overall: number) {
  return (6 + Math.min(3, Math.max(0, overall - 60) / 10)).toFixed(1).replace('.', ',');
}

function getClubInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function formatPlayerPosition(position: string) {
  const labels: Record<string, string> = {
    AM: 'MOC',
    CB: 'DC',
    CM: 'MC',
    DM: 'MDC',
    GK: 'GB',
    LB: 'DG',
    LM: 'MG',
    LW: 'AG',
    LWB: 'PIG',
    RB: 'DD',
    RM: 'MD',
    RW: 'AD',
    RWB: 'PIG',
    ST: 'BU',
  };

  return labels[position] ?? position;
}

function formatDiff(value: number) {
  return value > 0 ? `+${value}` : String(value);
}

function isHighlightedClub(standing: Standing, data: MySeason | undefined) {
  if (!data?.standings.length) {
    return standing.clubName === 'Bejaia FC';
  }

  return standing.isCurrentUserClub;
}

const styles = StyleSheet.create({
  activeClubName: {
    color: '#B8FF36',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,8,18,0.2)',
  },
  background: {
    flex: 1,
  },
  clubBadge: {
    alignItems: 'center',
    borderColor: 'rgba(141,255,26,0.35)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    marginRight: 5,
  },
  clubCell: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    minWidth: 0,
  },
  clubName: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '800',
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.78)',
    borderColor: 'rgba(234,243,255,0.35)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  content: {
    height: '100%',
    overflow: 'hidden',
    width: '100%',
  },
  competitionTabButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.72)',
    borderColor: 'rgba(170,210,245,0.32)',
    borderRadius: 7,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
  },
  competitionTabButtonActive: {
    backgroundColor: 'rgba(141,255,26,0.18)',
    borderColor: '#8DFF1A',
  },
  competitionTabButtonCup: {
    backgroundColor: 'rgba(255,193,7,0.18)',
    borderColor: '#FFC107',
  },
  competitionTabButtonFriendly: {
    backgroundColor: 'rgba(34,197,94,0.18)',
    borderColor: '#22C55E',
  },
  competitionTabsRow: {
    flexDirection: 'row',
    flexShrink: 0,
  },
  competitionTabText: {
    color: '#BFD0E1',
    fontWeight: '900',
    textAlign: 'center',
  },
  competitionTabTextActive: {
    color: '#FFFFFF',
  },
  currentMatchdayBadge: {
    backgroundColor: 'rgba(141,255,26,0.16)',
    borderColor: 'rgba(141,255,26,0.62)',
    borderRadius: 999,
    borderWidth: 1,
  },
  currentMatchdayText: {
    color: '#8DFF1A',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  cupTabButtonActive: {
    backgroundColor: 'rgba(255,193,7,0.18)',
    borderColor: '#FFC107',
  },
  cupTabButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.72)',
    borderColor: 'rgba(170,210,245,0.32)',
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
    minWidth: 106,
  },
  cupTabTextActive: {
    color: '#FFC107',
  },
  cupTabsContent: {
    paddingRight: 2,
  },
  cupTabsScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  cupBracketGrid: {
    flexDirection: 'row',
  },
  cupBracketMatch: {
    backgroundColor: 'rgba(4,21,36,0.76)',
    borderColor: 'rgba(170,210,245,0.22)',
    borderRadius: 6,
    borderWidth: 1,
  },
  cupBracketMatchCurrent: {
    backgroundColor: 'rgba(255,193,7,0.18)',
    borderColor: '#FFC107',
  },
  cupBracketMeta: {
    color: '#FFC107',
    fontWeight: '900',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  cupBracketRound: {
    backgroundColor: 'rgba(1,13,23,0.42)',
    borderColor: 'rgba(255,193,7,0.22)',
    borderRadius: 7,
    borderWidth: 1,
    padding: 6,
  },
  cupBracketRoundTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  cupBracketTeam: {
    color: '#EAF3FF',
    fontWeight: '900',
  },
  cupNotQualified: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  cupNotQualifiedIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,193,7,0.13)',
    borderColor: 'rgba(255,193,7,0.62)',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
  },
  cupNotQualifiedText: {
    color: '#BFD0E1',
    fontWeight: '800',
    textAlign: 'center',
  },
  cupNotQualifiedTextBlock: {
    alignItems: 'center',
    maxWidth: 420,
  },
  cupNotQualifiedTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  cupOverviewContent: {
    paddingHorizontal: 1,
  },
  cupOverviewScroll: {
    flex: 1,
    minHeight: 0,
  },
  cupPathCard: {
    backgroundColor: 'rgba(255,193,7,0.1)',
    borderColor: 'rgba(255,193,7,0.45)',
    borderRadius: 7,
    borderWidth: 1,
  },
  cupPathLabel: {
    color: '#FFC107',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  cupPathValue: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  cupSection: {
    backgroundColor: 'rgba(1,13,23,0.44)',
    borderColor: 'rgba(170,210,245,0.18)',
    borderRadius: 7,
    borderWidth: 1,
  },
  cupSectionTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  cupSectionTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  cupStatCard: {
    backgroundColor: 'rgba(4,21,36,0.76)',
    borderColor: 'rgba(170,210,245,0.22)',
    borderRadius: 6,
    borderWidth: 1,
    width: '48.8%',
  },
  cupStatEmpty: {
    color: '#9FB2C7',
    fontWeight: '800',
  },
  cupStatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cupStatTitle: {
    color: '#EAF3FF',
    fontWeight: '900',
  },
  diffCell: {
    color: '#EAF3FF',
    fontWeight: '800',
    textAlign: 'right',
    width: 25,
  },
  emptyCalendar: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
    justifyContent: 'center',
  },
  errorText: {
    color: '#FFB4B4',
    fontWeight: '800',
    textAlign: 'center',
  },
  fixtureAwayName: {
    textAlign: 'right',
  },
  fixtureCard: {
    backgroundColor: 'rgba(4,21,36,0.74)',
    borderColor: 'rgba(170,210,245,0.24)',
    borderWidth: 1,
    justifyContent: 'space-between',
    width: '48.8%',
  },
  fixtureCardCurrent: {
    backgroundColor: 'rgba(255,193,7,0.2)',
    borderColor: '#FFC107',
    shadowColor: '#FFC107',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  fixtureCardCup: {
    backgroundColor: 'rgba(168,85,247,0.22)',
    borderColor: '#A855F7',
    shadowColor: '#A855F7',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.32,
    shadowRadius: 8,
  },
  fixtureCardFriendly: {
    backgroundColor: 'rgba(34,197,94,0.22)',
    borderColor: '#22C55E',
    shadowColor: '#22C55E',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.32,
    shadowRadius: 8,
  },
  fixtureCardLive: {
    backgroundColor: 'rgba(255,193,7,0.2)',
    borderColor: '#FFC107',
    shadowColor: '#FFC107',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  fixtureCardPlayed: {
    backgroundColor: 'rgba(141,255,26,0.12)',
    borderColor: 'rgba(141,255,26,0.62)',
  },
  fixtureClubName: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '900',
  },
  fixtureDateBlock: {
    alignItems: 'flex-end',
    width: 55,
  },
  fixtureDateText: {
    color: '#9FB2C7',
    fontWeight: '800',
  },
  fixtureFooterLine: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'space-between',
  },
  fixtureMetaText: {
    color: '#BFD0E1',
    flex: 1,
    fontWeight: '700',
  },
  fixtureScore: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'center',
  },
  fixtureScoreBlock: {
    alignItems: 'center',
    width: 58,
  },
  fixtureSide: {
    flex: 1,
    minWidth: 0,
  },
  fixtureStatusBadge: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  fixtureStatusText: {
    color: '#EAF3FF',
    fontWeight: '400',
    textAlign: 'center',
  },
  fixtureTeamLine: {
    alignItems: 'center',
    backgroundColor: 'rgba(1,13,23,0.46)',
    borderColor: 'rgba(170,210,245,0.12)',
    borderRadius: 5,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  fixtureTeamCrest: {
    backgroundColor: 'rgba(234,243,255,0.08)',
    borderColor: 'rgba(234,243,255,0.18)',
    borderRadius: 4,
    borderWidth: 1,
    flexShrink: 0,
  },
  fixtureTeamScore: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'right',
    width: 20,
  },
  fixtureTeamsBlock: {
    gap: 3,
  },
  fixtureTopLine: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'space-between',
  },
  greenText: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  heroEventMuted: {
    color: '#9FB2C7',
    fontWeight: '800',
  },
  heroEventText: {
    color: '#EAF3FF',
    fontWeight: '800',
  },
  leagueCrest: {
    alignItems: 'center',
    borderColor: '#8DFF1A',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    marginRight: 12,
  },
  leagueCrestText: {
    color: '#EAF3FF',
    fontWeight: '900',
    marginBottom: -2,
  },
  leagueHeader: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  leagueIdentity: {
    flex: 1,
    minWidth: 0,
  },
  leagueMeta: {
    color: '#BFD0E1',
    fontWeight: '700',
  },
  leagueName: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  leaderClub: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 3,
    minWidth: 0,
    width: 50,
  },
  leaderClubText: {
    color: '#DDE8F4',
    flex: 1,
    fontWeight: '700',
  },
  leaderHeader: {
    alignItems: 'center',
    borderBottomColor: 'rgba(170,210,245,0.2)',
    borderBottomWidth: 1,
    borderTopColor: 'rgba(170,210,245,0.18)',
    borderTopWidth: 1,
    flexDirection: 'row',
  },
  leaderPlayer: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '800',
  },
  leaderPos: {
    color: '#EAF3FF',
    fontWeight: '800',
    width: 18,
  },
  leaderTableRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(170,210,245,0.12)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 5,
  },
  leaderValue: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'right',
    width: 26,
  },
  lineupsGrid: {
    flexDirection: 'row',
  },
  lineupColumn: {
    flex: 1,
    minWidth: 0,
  },
  lineupFormation: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'right',
  },
  lineupNumber: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'center',
    width: 20,
  },
  lineupOverall: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'right',
    width: 24,
  },
  lineupPlayer: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '800',
  },
  lineupPosition: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'center',
    width: 28,
  },
  lineupRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(170,210,245,0.12)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 3,
  },
  lineupTeamName: {
    color: '#FFFFFF',
    flex: 1,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  lineupTitleRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(170,210,245,0.18)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 5,
    marginBottom: 4,
    paddingBottom: 4,
  },
  logoArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoFootball: {
    color: '#FFFFFF',
    fontStyle: 'italic',
    fontWeight: '900',
    marginBottom: -4,
  },
  logoMain: {
    color: '#FFFFFF',
    fontStyle: 'italic',
    fontWeight: '900',
    marginRight: 4,
    textShadowColor: 'rgba(255,255,255,0.35)',
    textShadowRadius: 6,
  },
  logoRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  logoTextBlock: {
    alignItems: 'flex-start',
  },
  logoYear: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  mainGrid: {
    alignItems: 'stretch',
    flex: 1,
    flexDirection: 'column',
    minHeight: 0,
  },
  matchesScroll: {
    flex: 1,
    minHeight: 0,
  },
  matchesScrollContent: {
    paddingTop: 3,
  },
  matchdayGroup: {
    backgroundColor: 'rgba(1,13,23,0.44)',
    borderColor: 'rgba(170,210,245,0.18)',
    borderRadius: 7,
    borderWidth: 1,
  },
  matchdayBadges: {
    alignItems: 'flex-end',
    minWidth: 0,
  },
  matchdayCount: {
    color: '#9FB2C7',
    fontWeight: '800',
  },
  matchdayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  matchdayTitle: {
    color: '#EAF3FF',
    fontWeight: '900',
  },
  matchdayTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  matchdayTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  matchModal: {
    alignSelf: 'center',
    backgroundColor: 'rgba(2,22,37,0.98)',
    borderColor: 'rgba(141,255,26,0.48)',
    borderRadius: 7,
    borderWidth: 1,
    maxHeight: '94%',
    width: '96%',
  },
  matchHero: {
    alignItems: 'center',
    backgroundColor: 'rgba(1,13,23,0.84)',
    borderColor: 'rgba(132,203,247,0.48)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
  },
  matchInfoChip: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    minWidth: 0,
  },
  matchInfoLabel: {
    color: '#9FB2C7',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  matchInfoRibbon: {
    backgroundColor: 'rgba(4,21,36,0.78)',
    borderColor: 'rgba(132,203,247,0.36)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
  },
  matchInfoText: {
    flex: 1,
    minWidth: 0,
  },
  matchInfoValue: {
    color: '#EAF3FF',
    fontWeight: '900',
  },
  matchSheetGrid: {
    flexDirection: 'row',
  },
  metaDot: {
    backgroundColor: '#8DFF1A',
    borderRadius: 999,
    height: 3,
    width: 3,
  },
  metaLine: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  modalBackdrop: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(0,8,18,0.74)',
    justifyContent: 'center',
  },
  modalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  modalManager: {
    color: '#BFD0E1',
    fontWeight: '800',
  },
  modalCrestMain: {
    color: '#EAF3FF',
    fontWeight: '900',
    marginBottom: -2,
    textAlign: 'center',
  },
  modalScore: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  modalScoreBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 118,
  },
  modalScroll: {
    minHeight: 0,
  },
  modalSection: {
    backgroundColor: 'rgba(4,21,36,0.72)',
    borderColor: 'rgba(132,203,247,0.28)',
    borderRadius: 7,
    borderWidth: 1,
    padding: 6,
  },
  modalSubtitle: {
    color: '#BFD0E1',
    fontWeight: '800',
  },
  modalTeam: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    minWidth: 0,
  },
  modalTeamCrest: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,39,68,0.86)',
    borderColor: 'rgba(234,243,255,0.72)',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
  },
  modalTeamName: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  modalTeamRight: {
    flexDirection: 'row-reverse',
  },
  modalTeamText: {
    flex: 1,
    minWidth: 0,
  },
  modalTeamTextRight: {
    alignItems: 'flex-end',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  notificationDot: {
    backgroundColor: '#8DFF1A',
    borderColor: '#EAF3FF',
    borderRadius: 999,
    borderWidth: 1,
    height: 7,
    position: 'absolute',
    right: 2,
    top: 1,
    width: 7,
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
    backgroundColor: 'rgba(2,22,37,0.86)',
    borderColor: 'rgba(132,203,247,0.32)',
    borderWidth: 1,
    shadowColor: '#001222',
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },
  panelTitle: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '900',
  },
  panelTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  overallBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(141,255,26,0.16)',
    borderColor: '#8DFF1A',
    borderRadius: 999,
    borderWidth: 1,
  },
  overallText: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  playedBadge: {
    backgroundColor: 'rgba(141,255,26,0.16)',
    borderColor: 'rgba(141,255,26,0.45)',
  },
  liveBadge: {
    backgroundColor: 'rgba(255,193,7,0.18)',
    borderColor: 'rgba(255,193,7,0.68)',
  },
  posCell: {
    color: '#EAF3FF',
    fontWeight: '800',
    width: 25,
  },
  pressed: {
    opacity: 0.8,
  },
  ptsCell: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'right',
    width: 27,
  },
  roundButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.74)',
    borderColor: 'rgba(234,243,255,0.62)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  screen: {
    flex: 1,
  },
  rightMatchColumn: {
    flex: 1.35,
    minWidth: 0,
  },
  scoreboard: {
    alignItems: 'center',
    backgroundColor: 'rgba(1,13,23,0.78)',
    borderColor: 'rgba(170,210,245,0.18)',
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
  },
  scorePill: {
    backgroundColor: 'rgba(141,255,26,0.14)',
    borderColor: '#8DFF1A',
    borderRadius: 999,
    borderWidth: 1,
  },
  scorePillText: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  scheduledBadge: {
    backgroundColor: 'rgba(255,212,59,0.12)',
    borderColor: 'rgba(255,212,59,0.45)',
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  sectionHeadingText: {
    color: '#EAF3FF',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  selector: {
    alignItems: 'center',
    backgroundColor: 'rgba(3,18,31,0.72)',
    borderColor: 'rgba(170,210,245,0.32)',
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  selectorText: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '800',
  },
  standingHeader: {
    alignItems: 'center',
    borderBottomColor: 'rgba(170,210,245,0.2)',
    borderBottomWidth: 1,
    borderTopColor: 'rgba(170,210,245,0.22)',
    borderTopWidth: 1,
    flexDirection: 'row',
  },
  standingRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(170,210,245,0.12)',
    borderBottomWidth: 1,
    flexDirection: 'row',
  },
  standingRowActive: {
    backgroundColor: 'rgba(141,255,26,0.46)',
    borderColor: '#8DFF1A',
    borderWidth: 1,
    shadowColor: '#8DFF1A',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 8,
  },
  standingRowPromotion: {
    backgroundColor: 'rgba(42,183,79,0.16)',
    borderLeftColor: '#8DFF1A',
    borderLeftWidth: 3,
  },
  standingRowRelegation: {
    backgroundColor: 'rgba(255,77,61,0.15)',
    borderLeftColor: '#FF4D3D',
    borderLeftWidth: 3,
  },
  statePanel: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  standingsScroll: {
    flex: 1,
    minHeight: 0,
  },
  standingsScrollContent: {
    paddingBottom: 6,
  },
  spotlightBody: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  spotlightMeta: {
    color: '#BFD0E1',
    fontWeight: '800',
  },
  spotlightName: {
    color: '#FFFFFF',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  spotlightPanel: {
    minHeight: 108,
  },
  spotlightTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  ratingPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(141,255,26,0.16)',
    borderColor: '#8DFF1A',
    borderRadius: 5,
    borderWidth: 1,
    marginVertical: 3,
  },
  ratingText: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  shirtCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,39,68,0.88)',
    borderColor: 'rgba(132,203,247,0.42)',
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
  },
  shirtNumber: {
    color: '#FFFFFF',
    fontWeight: '900',
    marginTop: -2,
  },
  statsRows: {
    borderColor: 'rgba(170,210,245,0.12)',
    borderRadius: 6,
    borderWidth: 1,
    overflow: 'hidden',
    paddingVertical: 3,
  },
  statLabel: {
    color: '#BFD0E1',
    fontWeight: '800',
    textAlign: 'center',
    width: 58,
  },
  statBarFill: {
    backgroundColor: '#8DFF1A',
    height: 4,
  },
  statBarFillMuted: {
    backgroundColor: '#6D7890',
    height: 4,
  },
  statBarsWrap: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  statBarTrack: {
    backgroundColor: 'rgba(170,210,245,0.25)',
    flex: 1,
    height: 4,
    overflow: 'hidden',
  },
  statRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 4,
  },
  statValue: {
    color: '#EAF3FF',
    fontWeight: '900',
    textAlign: 'center',
    width: 34,
  },
  statsPanel: {
    flex: 1.45,
    minWidth: 0,
  },
  substitutionTitle: {
    color: '#EAF3FF',
    fontWeight: '900',
    marginBottom: 2,
  },
  substitutionsBox: {
    backgroundColor: 'rgba(1,13,23,0.52)',
    borderColor: 'rgba(170,210,245,0.12)',
    borderRadius: 6,
    borderWidth: 1,
  },
  summaryList: {
    gap: 3,
  },
  summaryText: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '800',
  },
  timelineMinute: {
    color: '#8DFF1A',
    fontWeight: '900',
    width: 28,
  },
  timelinePanel: {
    flex: 1,
  },
  timelineRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(170,210,245,0.12)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 5,
    minHeight: 18,
  },
  tablePanel: {
    flex: 1,
    minHeight: 0,
  },
  tableWrap: {
    flex: 1,
    minHeight: 0,
  },
  tabButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.72)',
    borderColor: 'rgba(170,210,245,0.32)',
    borderRadius: 7,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
  },
  tabButtonActive: {
    backgroundColor: 'rgba(141,255,26,0.18)',
    borderColor: '#8DFF1A',
  },
  tabText: {
    color: '#BFD0E1',
    fontWeight: '900',
    textAlign: 'center',
  },
  tabTextActive: {
    color: '#8DFF1A',
  },
  tabsRow: {
    flexDirection: 'row',
    flexShrink: 0,
  },
  tinyCell: {
    color: '#EAF3FF',
    fontWeight: '800',
    textAlign: 'center',
    width: 18,
  },
  titleLine: {
    backgroundColor: '#8DFF1A',
    height: 1,
    opacity: 0.85,
  },
  topControls: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'absolute',
    zIndex: 2,
  },
  zeroStatsRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(170,210,245,0.12)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  zeroStatsText: {
    color: '#BFD0E1',
    flex: 1,
    fontWeight: '800',
  },
  zeroStatsValue: {
    fontWeight: '900',
    textAlign: 'right',
    width: 28,
  },
});
