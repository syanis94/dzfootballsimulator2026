import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  CalendarDays,
  Medal,
  Shield,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getClubProfile, type ClubProfile } from '@/features/clubs/api/clubs-api';
import { ClubAssetImage } from '@/features/clubs/components/club-asset-image';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');

function textStyle(scale: GameScale, size: number, extra?: StyleProp<TextStyle>) {
  return [{ fontSize: scale.fs(size), lineHeight: scale.fs(size + 3) }, extra];
}

export function ClubProfileScreen() {
  const scale = useGameScale();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ clubId?: string | string[] }>();
  const clubId = Array.isArray(params.clubId) ? params.clubId[0] : params.clubId;

  const {
    data,
    error,
    isLoading,
  } = useQuery({
    enabled: Boolean(clubId),
    queryFn: () => getClubProfile(clubId ?? ''),
    queryKey: ['club-profile', clubId],
  });

  const profile = data?.profile;

  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.background} testID="club-profile-background">
      <View style={styles.backdrop} />
      <View
        style={[
          styles.content,
          {
            paddingBottom: scale.s(16),
            paddingHorizontal: scale.sx(18),
            paddingTop: Math.max(insets.top + scale.sy(4), scale.sy(8)),
          },
        ]}>
        <View style={[styles.topBar, { minHeight: scale.s(34) }]}>
          <Pressable
            accessibilityLabel="Retour"
            accessibilityRole="button"
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backButton,
              {
                borderRadius: scale.s(8),
                height: scale.s(31),
                width: scale.s(31),
              },
              pressed && styles.pressed,
            ]}>
            <ArrowLeft color="#EAF3FF" size={scale.s(17)} strokeWidth={2.6} />
          </Pressable>

          <View style={styles.logoArea}>
            <View style={[styles.titleLine, { width: scale.s(30) }]} />
            <AppText style={textStyle(scale, 14, styles.pageTitle)}>Fiche équipe</AppText>
            <View style={[styles.titleLine, { width: scale.s(30) }]} />
          </View>

          <View style={{ width: scale.s(31) }} />
        </View>

        {isLoading ? (
          <ProfilePanel scale={scale} style={styles.centerPanel}>
            <ActivityIndicator color="#8DFF1A" />
            <AppText style={textStyle(scale, 10, styles.mutedText)}>Chargement de la fiche club...</AppText>
          </ProfilePanel>
        ) : error || !profile ? (
          <ProfilePanel scale={scale} style={styles.centerPanel}>
            <AppText style={textStyle(scale, 11, styles.errorText)}>Impossible de charger cette équipe.</AppText>
          </ProfilePanel>
        ) : (
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { gap: scale.s(7), paddingBottom: scale.s(12) }]}
            showsVerticalScrollIndicator={false}
            testID="club-profile-scroll">
            <ClubIdentityPanel profile={profile} scale={scale} />

            <View style={[styles.mainGrid, { gap: scale.s(7) }]}>
              <ProfilePanel scale={scale} style={styles.gridPanel}>
                <SectionTitle icon={Users} scale={scale} title="Bilan équipe" />
                <View style={[styles.metricGrid, { gap: scale.s(5) }]}>
                  <MetricTile label="Matchs" scale={scale} value={profile.stats.matches} />
                  <MetricTile label="V-N-D" scale={scale} value={`${profile.stats.won}-${profile.stats.drawn}-${profile.stats.lost}`} />
                  <MetricTile label="Buts" scale={scale} value={`${profile.stats.goalsFor}-${profile.stats.goalsAgainst}`} />
                  <MetricTile label="Diff." scale={scale} value={formatSigned(profile.stats.goalDifference)} />
                  <MetricTile label="Sans encaisser" scale={scale} value={profile.stats.cleanSheets} />
                  <MetricTile label="Cartons" scale={scale} value={`${profile.stats.yellowCards}J ${profile.stats.redCards}R`} />
                </View>
                <View style={[styles.formRow, { gap: scale.s(4), marginTop: scale.s(5) }]}>
                  <AppText style={textStyle(scale, 8, styles.rowLabel)}>Forme</AppText>
                  {profile.stats.form.length > 0 ? (
                    profile.stats.form.map((result, index) => (
                      <View
                        key={`${result}-${index}`}
                        style={[
                          styles.formBubble,
                          {
                            height: scale.s(16),
                            width: scale.s(16),
                          },
                          result === 'N' && styles.formBubbleDraw,
                          result === 'D' && styles.formBubbleLoss,
                        ]}>
                        <AppText style={textStyle(scale, 9, styles.formText)}>{result}</AppText>
                      </View>
                    ))
                  ) : (
                    <AppText style={textStyle(scale, 8, styles.mutedText)}>Aucun match joué</AppText>
                  )}
                </View>
              </ProfilePanel>

              <ProfilePanel scale={scale} style={styles.gridPanel}>
                <SectionTitle icon={Shield} scale={scale} title="Classement" />
                {profile.standing ? (
                  <View style={[styles.metricGrid, { gap: scale.s(5) }]}>
                    <MetricTile label="Position" scale={scale} value={profile.standing.position ? `${profile.standing.position}e` : '-'} />
                    <MetricTile label="Points" scale={scale} value={profile.standing.points} />
                    <MetricTile label="Joués" scale={scale} value={profile.standing.played} />
                    <MetricTile label="Gagnés" scale={scale} value={profile.standing.won} />
                    <MetricTile label="Nuls" scale={scale} value={profile.standing.drawn} />
                    <MetricTile label="Défaites" scale={scale} value={profile.standing.lost} />
                  </View>
                ) : (
                  <AppText style={textStyle(scale, 9, styles.mutedText)}>Classement pas encore disponible.</AppText>
                )}
                <View style={[styles.competitionSplit, { gap: scale.s(4), marginTop: scale.s(5) }]}>
                  <MiniSplit label="Championnat" scale={scale} value={profile.stats.championshipMatches} />
                  <MiniSplit label="Coupes" scale={scale} value={profile.stats.cupMatches} />
                  <MiniSplit label="Amicaux" scale={scale} value={profile.stats.friendlyMatches} />
                </View>
              </ProfilePanel>
            </View>

            <View style={[styles.bottomGrid, { gap: scale.s(7) }]}>
              <ProfilePanel scale={scale} style={styles.bottomPanel}>
                <SectionTitle icon={Trophy} scale={scale} title="Palmarès" />
                <View style={[styles.trophyTotals, { gap: scale.s(5) }]}>
                  <MetricTile label="Total" scale={scale} value={profile.trophies.totals.all} />
                  <MetricTile label="Championnats" scale={scale} value={profile.trophies.totals.championships} />
                  <MetricTile label="Coupes" scale={scale} value={profile.trophies.totals.cups} />
                </View>
                <View style={[styles.list, { gap: scale.s(4), marginTop: scale.s(5) }]}>
                  {profile.trophies.recent.length > 0 ? (
                    profile.trophies.recent.map((trophy) => (
                      <View key={trophy.id} style={[styles.listRow, { minHeight: scale.s(19), paddingHorizontal: scale.s(6) }]}>
                        <Medal color="#F7D57A" size={scale.s(12)} strokeWidth={2.4} />
                        <AppText numberOfLines={1} style={textStyle(scale, 8, styles.listText)}>{trophy.detail}</AppText>
                      </View>
                    ))
                  ) : (
                    <AppText style={textStyle(scale, 9, styles.mutedText)}>Aucun titre gagné pour le moment.</AppText>
                  )}
                </View>
              </ProfilePanel>

              <ProfilePanel scale={scale} style={styles.bottomPanel}>
                <SectionTitle icon={CalendarDays} scale={scale} title="Derniers matchs" />
                <View style={[styles.list, { gap: scale.s(4) }]}>
                  {profile.recentMatches.length > 0 ? (
                    profile.recentMatches.map((match) => (
                      <RecentMatchRow key={match.id} match={match} scale={scale} />
                    ))
                  ) : (
                    <AppText style={textStyle(scale, 9, styles.mutedText)}>Aucun match terminé.</AppText>
                  )}
                </View>
              </ProfilePanel>
            </View>
          </ScrollView>
        )}
      </View>
    </ImageBackground>
  );
}

function ClubIdentityPanel({ profile, scale }: { profile: ClubProfile; scale: GameScale }) {
  const club = profile.club;
  const crestUrl = club.crestUrl ?? club.assets?.crest?.url ?? null;
  const homeKitUrl = club.homeKitUrl ?? club.assets?.homeKit?.url ?? null;
  const awayKitUrl = club.awayKitUrl ?? club.assets?.awayKit?.url ?? null;

  return (
    <ProfilePanel scale={scale} style={[styles.identityPanel, { minHeight: scale.s(76), padding: scale.s(7) }]}>
      <ClubAssetImage
        fallback={<Shield color="#F7D57A" size={scale.s(34)} strokeWidth={2.4} />}
        size={scale.s(58)}
        style={styles.mainCrest}
        url={crestUrl}
      />

      <View style={styles.identityText}>
        <AppText numberOfLines={1} style={textStyle(scale, 16, styles.clubName)}>{club.name}</AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 9, styles.clubMeta)}>
          {club.city} • {club.wilaya} • {club.divisionName ?? 'Division à confirmer'}
        </AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 9, styles.clubMeta)}>
          Stade {club.stadiumName} • Ultras {club.ultrasName}
        </AppText>
        <View style={[styles.identityBadges, { gap: scale.s(5), marginTop: scale.s(5) }]}>
          <InfoBadge label="Note équipe" scale={scale} value={club.teamOverall || '-'} />
          <InfoBadge label="Moyenne" scale={scale} value={club.squadAverageOverall || '-'} />
          <InfoBadge label="Coach" scale={scale} value={club.managerName ?? 'Manager'} />
        </View>
      </View>

      <View style={[styles.kitsBox, { gap: scale.s(5) }]}>
        <ClubAssetImage
          fallback={<Shield color="#EAF3FF" size={scale.s(16)} strokeWidth={2.2} />}
          size={scale.s(36)}
          style={styles.kitThumb}
          url={homeKitUrl}
        />
        <ClubAssetImage
          fallback={<Shield color="#AFC7D8" size={scale.s(16)} strokeWidth={2.2} />}
          size={scale.s(36)}
          style={styles.kitThumb}
          url={awayKitUrl}
        />
      </View>
    </ProfilePanel>
  );
}

function ProfilePanel({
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
          borderRadius: scale.s(8),
          gap: scale.s(5),
          padding: scale.s(7),
        },
        style,
      ]}>
      {children}
    </View>
  );
}

function SectionTitle({ icon: Icon, scale, title }: { icon: LucideIcon; scale: GameScale; title: string }) {
  return (
    <View style={[styles.sectionTitle, { gap: scale.s(5) }]}>
      <Icon color="#8DFF1A" size={scale.s(13)} strokeWidth={2.4} />
      <AppText style={textStyle(scale, 10, styles.sectionTitleText)}>{title}</AppText>
    </View>
  );
}

function MetricTile({ label, scale, value }: { label: string; scale: GameScale; value: number | string }) {
  return (
    <View style={[styles.metricTile, { minHeight: scale.s(29), paddingHorizontal: scale.s(6) }]}>
      <AppText numberOfLines={1} style={textStyle(scale, 7, styles.metricLabel)}>{label}</AppText>
      <AppText numberOfLines={1} style={textStyle(scale, 11, styles.metricValue)}>{value}</AppText>
    </View>
  );
}

function InfoBadge({ label, scale, value }: { label: string; scale: GameScale; value: number | string }) {
  return (
    <View style={[styles.infoBadge, { minHeight: scale.s(23), paddingHorizontal: scale.s(7) }]}>
      <AppText numberOfLines={1} style={textStyle(scale, 7, styles.metricLabel)}>{label}</AppText>
      <AppText numberOfLines={1} style={textStyle(scale, 9, styles.badgeValue)}>{value}</AppText>
    </View>
  );
}

function MiniSplit({ label, scale, value }: { label: string; scale: GameScale; value: number }) {
  return (
    <View style={styles.miniSplit}>
      <AppText numberOfLines={1} style={textStyle(scale, 7, styles.metricLabel)}>{label}</AppText>
      <AppText style={textStyle(scale, 9, styles.badgeValue)}>{value}</AppText>
    </View>
  );
}

function RecentMatchRow({ match, scale }: { match: ClubProfile['recentMatches'][number]; scale: GameScale }) {
  return (
    <View style={[styles.matchRow, { minHeight: scale.s(24), paddingHorizontal: scale.s(6) }]}>
      <View style={[styles.resultPill, match.result === 'N' && styles.resultPillDraw, match.result === 'D' && styles.resultPillLoss]}>
        <AppText style={textStyle(scale, 8, styles.resultText)}>{match.result}</AppText>
      </View>
      <View style={styles.matchTextBlock}>
        <AppText numberOfLines={1} style={textStyle(scale, 8, styles.listText)}>
          {match.homeClubName} {match.homeScore} - {match.awayScore} {match.awayClubName}
        </AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.matchMeta)}>
          {formatCompetition(match.competitionType)} • {formatPlayedAt(match.playedAt)}
        </AppText>
      </View>
    </View>
  );
}

function formatSigned(value: number) {
  return value > 0 ? `+${value}` : String(value);
}

function formatCompetition(value: string) {
  if (value === 'CHAMPIONSHIP') return 'Championnat';
  if (value === 'FRIENDLY') return 'Amical';
  if (value === 'WILAYA_CUP') return 'Coupe Wilaya';
  if (value === 'REGIONAL_CUP') return 'Coupe Régionale';
  if (value === 'SECTOR_CUP') return 'Coupe secteur';
  if (value === 'ALGERIA_CUP') return "Coupe d'Algérie";
  return value;
}

function formatPlayedAt(value: string | null) {
  if (!value) {
    return 'Date inconnue';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Date inconnue';
  }

  return new Intl.DateTimeFormat('fr-DZ', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,5,15,0.42)',
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,22,38,0.9)',
    borderColor: 'rgba(120,210,255,0.42)',
    borderWidth: 1,
    justifyContent: 'center',
  },
  background: {
    flex: 1,
  },
  badgeValue: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  bottomGrid: {
    flexDirection: 'row',
  },
  bottomPanel: {
    flex: 1,
    minHeight: 0,
  },
  centerPanel: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  clubMeta: {
    color: '#AFC7D8',
    fontWeight: '700',
  },
  clubName: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  competitionSplit: {
    flexDirection: 'row',
  },
  content: {
    flex: 1,
    overflow: 'hidden',
    width: '100%',
  },
  errorText: {
    color: '#FFB4B4',
    fontWeight: '800',
    textAlign: 'center',
  },
  formBubble: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.18)',
    borderColor: '#8DFF1A',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  formBubbleDraw: {
    backgroundColor: 'rgba(175,199,216,0.14)',
    borderColor: '#AFC7D8',
  },
  formBubbleLoss: {
    backgroundColor: 'rgba(255,61,61,0.14)',
    borderColor: '#FF4D3D',
  },
  formRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  formText: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  gridPanel: {
    flex: 1,
  },
  identityBadges: {
    flexDirection: 'row',
  },
  identityPanel: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  identityText: {
    flex: 1,
    minWidth: 0,
  },
  infoBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.76)',
    borderColor: 'rgba(120,210,255,0.24)',
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
    minWidth: 0,
  },
  kitThumb: {
    backgroundColor: 'rgba(5,22,38,0.92)',
    borderColor: 'rgba(247,213,122,0.5)',
    borderRadius: 7,
    borderWidth: 1,
  },
  kitsBox: {
    flexDirection: 'row',
  },
  list: {},
  listRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.58)',
    borderColor: 'rgba(120,210,255,0.18)',
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
  },
  listText: {
    color: '#FFFFFF',
    flex: 1,
    fontWeight: '900',
  },
  logoArea: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  mainCrest: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,32,58,0.92)',
    borderColor: '#D7B46E',
    borderRadius: 10,
    borderWidth: 2,
    justifyContent: 'center',
  },
  mainGrid: {
    flexDirection: 'row',
  },
  matchMeta: {
    color: '#AFC7D8',
    fontWeight: '700',
  },
  matchRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.58)',
    borderColor: 'rgba(120,210,255,0.18)',
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
  },
  matchTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metricLabel: {
    color: '#AFC7D8',
    fontWeight: '700',
  },
  metricTile: {
    backgroundColor: 'rgba(8,30,50,0.76)',
    borderColor: 'rgba(120,210,255,0.24)',
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
    minWidth: '30%',
  },
  metricValue: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  miniSplit: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.1)',
    borderColor: 'rgba(141,255,26,0.26)',
    borderRadius: 7,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  mutedText: {
    color: '#AFC7D8',
    fontWeight: '700',
  },
  pageTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  panel: {
    backgroundColor: 'rgba(3,19,34,0.84)',
    borderColor: 'rgba(120,210,255,0.38)',
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.72,
  },
  resultPill: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.18)',
    borderColor: '#8DFF1A',
    borderRadius: 999,
    borderWidth: 1,
    height: 18,
    justifyContent: 'center',
    width: 18,
  },
  resultPillDraw: {
    backgroundColor: 'rgba(175,199,216,0.14)',
    borderColor: '#AFC7D8',
  },
  resultPillLoss: {
    backgroundColor: 'rgba(255,61,61,0.14)',
    borderColor: '#FF4D3D',
  },
  resultText: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  rowLabel: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  scrollContent: {
    minHeight: '100%',
  },
  sectionTitle: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  sectionTitleText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  titleLine: {
    backgroundColor: '#8DFF1A',
    height: 1,
    opacity: 0.78,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  trophyTotals: {
    flexDirection: 'row',
  },
});
