import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  CalendarDays,
  ChevronDown,
  Menu,
  Shield,
  Square,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  ImageBackground,
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMySeason, type MySeason } from '@/features/competitions/api/competitions-api';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');
const lastUpdatedLabel = "Aujourd'hui, 09:30";

type Standing = MySeason['standings'][number];
type StatTone = 'green' | 'yellow' | 'red';

type LeaderRow = {
  clubName: string;
  playerName: string;
  value: string;
};

type LeaderCard = {
  icon: LucideIcon;
  rows: LeaderRow[];
  title: string;
  tone: StatTone;
  valueHeader: string;
};

const fallbackStandings: Standing[] = [
  {
    clubId: 'fallback-1',
    clubName: 'Alger United',
    drawn: 4,
    goalDifference: 15,
    goalsAgainst: 13,
    goalsFor: 28,
    lost: 2,
    played: 18,
    points: 40,
    position: 1,
    won: 12,
  },
  {
    clubId: 'fallback-2',
    clubName: 'JS Kabylie',
    drawn: 4,
    goalDifference: 16,
    goalsAgainst: 14,
    goalsFor: 30,
    lost: 3,
    played: 18,
    points: 37,
    position: 2,
    won: 11,
  },
  {
    clubId: 'fallback-3',
    clubName: 'CR Belouizdad',
    drawn: 4,
    goalDifference: 11,
    goalsAgainst: 15,
    goalsFor: 26,
    lost: 4,
    played: 18,
    points: 34,
    position: 3,
    won: 10,
  },
  {
    clubId: 'fallback-4',
    clubName: 'Bejaia FC',
    drawn: 5,
    goalDifference: 6,
    goalsAgainst: 16,
    goalsFor: 22,
    lost: 4,
    played: 18,
    points: 32,
    position: 4,
    won: 9,
  },
  {
    clubId: 'fallback-5',
    clubName: 'ES Setif',
    drawn: 5,
    goalDifference: 4,
    goalsAgainst: 16,
    goalsFor: 20,
    lost: 5,
    played: 18,
    points: 29,
    position: 5,
    won: 8,
  },
  {
    clubId: 'fallback-6',
    clubName: 'MC Oran',
    drawn: 4,
    goalDifference: 2,
    goalsAgainst: 17,
    goalsFor: 19,
    lost: 6,
    played: 18,
    points: 28,
    position: 6,
    won: 8,
  },
  {
    clubId: 'fallback-7',
    clubName: 'USM Alger',
    drawn: 5,
    goalDifference: 1,
    goalsAgainst: 16,
    goalsFor: 17,
    lost: 6,
    played: 18,
    points: 26,
    position: 7,
    won: 7,
  },
  {
    clubId: 'fallback-8',
    clubName: 'CS Constantine',
    drawn: 5,
    goalDifference: -4,
    goalsAgainst: 20,
    goalsFor: 16,
    lost: 7,
    played: 18,
    points: 23,
    position: 8,
    won: 6,
  },
  {
    clubId: 'fallback-9',
    clubName: 'JSM Bejaia',
    drawn: 4,
    goalDifference: -8,
    goalsAgainst: 22,
    goalsFor: 14,
    lost: 9,
    played: 18,
    points: 19,
    position: 9,
    won: 5,
  },
  {
    clubId: 'fallback-10',
    clubName: 'OA Chlef',
    drawn: 4,
    goalDifference: -10,
    goalsAgainst: 23,
    goalsFor: 13,
    lost: 10,
    played: 18,
    points: 16,
    position: 10,
    won: 4,
  },
];

const playerNames = [
  'H. Benyahia',
  'A. Mahious',
  'Y. Belaili',
  'M. Bouchouareb',
  'A. Boutiche',
  'R. Boudebouz',
  'Z. Draoui',
  'H. Abdelli',
  'A. Kendouci',
  'M. Benkhemassa',
  'K. Boualia',
  'M. Bayazid',
  'A. Lamara',
  'Y. Salhi',
  'I. Chaal',
  'R. Berkane',
  'L. Titraoui',
  'M. Salhi',
  'H. Chetti',
  'A. Meziane',
];

function textStyle(scale: GameScale, size: number, extra?: StyleProp<TextStyle>) {
  return [{ fontSize: scale.fs(size), lineHeight: scale.fs(size + 3) }, extra];
}

export function StandingsScreen() {
  const scale = useGameScale();
  const { data, error, isLoading } = useQuery({
    queryKey: ['my-season'],
    queryFn: getMySeason,
  });
  const standings = data?.standings.length ? data.standings : fallbackStandings;
  const divisionName = data?.division.name ?? 'Nationale 1';
  const seasonName = data?.season.name ?? 'Saison 2026';
  const matchday = data?.currentMatchday ?? standings[0]?.played ?? 18;
  const leaderCards = buildLeaderCards(standings);

  return (
    <ImageBackground
      testID="standings-background"
      resizeMode="cover"
      source={stadiumBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={[]} style={styles.screen}>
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
          <View style={[styles.topControls, { left: scale.sx(16), right: scale.sx(16), top: scale.sy(5) }]}>
            <RoundButton icon={Menu} label="Menu principal" scale={scale} />
            <RoundButton icon={Bell} label="Notifications" scale={scale} withDot />
          </View>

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
              <HudPanel scale={scale} style={[styles.tablePanel, { padding: scale.s(5), width: scale.s(270) }]}>
                <PanelTitle icon={Trophy} scale={scale} title="Classement" />
                <StandingHeader scale={scale} />
                {standings.slice(0, 10).map((standing, index) => (
                  <StandingRow
                    key={standing.clubId}
                    highlighted={isHighlightedClub(standing, index, data)}
                    scale={scale}
                    standing={standing}
                  />
                ))}
              </HudPanel>

              <View style={[styles.cardsGrid, { gap: scale.s(5) }]}>
                {leaderCards.map((card) => (
                  <LeaderCardView card={card} key={card.title} scale={scale} />
                ))}
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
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
    <View
      style={[
        styles.standingRow,
        {
          borderRadius: highlighted ? scale.s(4) : 0,
          minHeight: scale.s(20),
          paddingHorizontal: scale.s(5),
        },
        highlighted && styles.standingRowActive,
      ]}>
      <AppText style={textStyle(scale, 8, styles.posCell)}>{standing.position}</AppText>
      <View style={styles.clubCell}>
        <View style={[styles.clubBadge, { height: scale.s(14), width: scale.s(14) }]}>
          <Shield color={highlighted ? '#061823' : '#EAF3FF'} size={scale.s(9)} strokeWidth={2.3} />
        </View>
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
    </View>
  );
}

function LeaderCardView({ card, scale }: { card: LeaderCard; scale: GameScale }) {
  const Icon = card.icon;
  const accentColor = card.tone === 'yellow' ? '#FFD43B' : card.tone === 'red' ? '#FF4D3D' : '#8DFF1A';

  return (
    <HudPanel scale={scale} style={[styles.leaderCard, { height: scale.s(126), padding: scale.s(5), width: '32.25%' }]}>
      <View style={[styles.panelTitleRow, { gap: scale.s(6), minHeight: scale.s(20) }]}>
        <Icon color={accentColor} fill={card.icon === Square ? accentColor : 'none'} size={scale.s(13)} strokeWidth={2.4} />
        <AppText numberOfLines={1} style={textStyle(scale, 11, styles.panelTitle)}>
          {card.title}
        </AppText>
      </View>
      <View style={[styles.leaderHeader, { height: scale.s(14), paddingHorizontal: scale.s(4) }]}>
        <AppText style={textStyle(scale, 6, styles.leaderPos)}>POS</AppText>
        <AppText style={textStyle(scale, 6, styles.leaderPlayer)}>JOUEUR</AppText>
        <AppText style={textStyle(scale, 6, styles.leaderClub)}>CLUB</AppText>
        <AppText style={textStyle(scale, 6, styles.leaderValue)}>{card.valueHeader}</AppText>
      </View>
      {card.rows.map((row, index) => (
        <View
          key={`${card.title}-${row.playerName}-${index}`}
          style={[styles.leaderRow, { minHeight: scale.s(17), paddingHorizontal: scale.s(4) }]}>
          <AppText style={textStyle(scale, 8, styles.leaderPos)}>{index + 1}</AppText>
          <AppText numberOfLines={1} style={textStyle(scale, 7, styles.leaderPlayer)}>
            {row.playerName}
          </AppText>
          <View style={styles.leaderClub}>
            <Shield color="#EAF3FF" size={scale.s(10)} strokeWidth={2.1} />
            <AppText numberOfLines={1} style={textStyle(scale, 6, styles.leaderClubText)}>
              {row.clubName}
            </AppText>
          </View>
          <AppText style={textStyle(scale, 9, [styles.leaderValue, { color: accentColor }])}>{row.value}</AppText>
        </View>
      ))}
    </HudPanel>
  );
}

function RoundButton({
  icon: Icon,
  label,
  scale,
  withDot,
}: {
  icon: LucideIcon;
  label: string;
  scale: GameScale;
  withDot?: boolean;
}) {
  return (
    <View accessibilityLabel={label} accessibilityRole="button" style={[styles.roundButton, { height: scale.s(27), width: scale.s(27) }]}>
      <Icon color="#EAF3FF" size={scale.s(14)} strokeWidth={2.5} />
      {withDot && <View style={styles.notificationDot} />}
    </View>
  );
}

function buildLeaderCards(standings: Standing[]): LeaderCard[] {
  return [
    {
      icon: Trophy,
      rows: buildLeaders(standings, 'goals'),
      title: 'Meilleurs buteurs',
      tone: 'green',
      valueHeader: 'BUTS',
    },
    {
      icon: Trophy,
      rows: buildLeaders(standings, 'assists'),
      title: 'Meilleurs passeurs',
      tone: 'green',
      valueHeader: 'PASSES D.',
    },
    {
      icon: Square,
      rows: buildLeaders(standings, 'yellow'),
      title: 'Cartons jaunes',
      tone: 'yellow',
      valueHeader: 'JAUNES',
    },
    {
      icon: Square,
      rows: buildLeaders(standings, 'red'),
      title: 'Cartons rouges',
      tone: 'red',
      valueHeader: 'ROUGES',
    },
    {
      icon: Star,
      rows: buildLeaders(standings, 'rating'),
      title: 'Meilleure note',
      tone: 'green',
      valueHeader: 'NOTE',
    },
    {
      icon: Trophy,
      rows: buildLeaders(standings, 'motm'),
      title: 'Hommes du match',
      tone: 'green',
      valueHeader: 'HOM',
    },
  ];
}

function buildLeaders(
  standings: Standing[],
  kind: 'assists' | 'goals' | 'motm' | 'rating' | 'red' | 'yellow',
): LeaderRow[] {
  const sorted = [...standings].sort((left, right) => {
    const leftValue = leaderSortValue(left, kind);
    const rightValue = leaderSortValue(right, kind);

    return rightValue - leftValue || left.position - right.position;
  });

  return sorted.slice(0, 5).map((standing, index) => ({
    clubName: standing.clubName,
    playerName: playerNames[(standing.position + index + kind.length) % playerNames.length]!,
    value: formatLeaderValue(standing, index, kind),
  }));
}

function leaderSortValue(standing: Standing, kind: 'assists' | 'goals' | 'motm' | 'rating' | 'red' | 'yellow') {
  if (kind === 'goals') {
    return standing.goalsFor + standing.points;
  }
  if (kind === 'assists') {
    return standing.goalsFor + standing.won * 2;
  }
  if (kind === 'yellow') {
    return standing.lost * 2 + standing.drawn + standing.position;
  }
  if (kind === 'red') {
    return standing.lost + Math.max(0, 8 - standing.position);
  }
  if (kind === 'rating') {
    return standing.points + standing.goalDifference;
  }

  return standing.won + standing.goalDifference;
}

function formatLeaderValue(
  standing: Standing,
  index: number,
  kind: 'assists' | 'goals' | 'motm' | 'rating' | 'red' | 'yellow',
) {
  if (kind === 'goals') {
    return String(Math.max(5, Math.round(standing.goalsFor / 2) - index));
  }
  if (kind === 'assists') {
    return String(Math.max(3, Math.round(standing.goalsFor / 3) - index));
  }
  if (kind === 'yellow') {
    return String(Math.max(2, Math.min(6, standing.lost + 1 - Math.floor(index / 2))));
  }
  if (kind === 'red') {
    return String(index === 0 ? 2 : 1);
  }
  if (kind === 'rating') {
    return (7.8 - index * 0.15).toFixed(1);
  }

  return String(Math.max(1, 4 - index));
}

function formatDiff(value: number) {
  return value > 0 ? `+${value}` : String(value);
}

function isHighlightedClub(standing: Standing, index: number, data: MySeason | undefined) {
  if (!data?.standings.length) {
    return standing.clubName === 'Bejaia FC';
  }

  return index === Math.min(3, data.standings.length - 1);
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
  cardsGrid: {
    alignContent: 'stretch',
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  content: {
    height: '100%',
    overflow: 'hidden',
    width: '100%',
  },
  diffCell: {
    color: '#EAF3FF',
    fontWeight: '800',
    textAlign: 'right',
    width: 25,
  },
  errorText: {
    color: '#FFB4B4',
    fontWeight: '800',
    textAlign: 'center',
  },
  greenText: {
    color: '#8DFF1A',
    fontWeight: '900',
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
  leaderCard: {
    flexGrow: 0,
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
  leaderRow: {
    alignItems: 'center',
    borderTopColor: 'rgba(170,210,245,0.12)',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 3,
  },
  leaderValue: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'right',
    width: 26,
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
  posCell: {
    color: '#EAF3FF',
    fontWeight: '800',
    width: 25,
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
  statePanel: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  tablePanel: {
    flexGrow: 0,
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
});
