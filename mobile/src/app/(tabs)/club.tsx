import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  ChevronRight,
  Edit3,
  Euro,
  Home,
  Menu,
  Shield,
  Star,
  Target,
  Trophy,
  Users,
  WalletCards,
} from 'lucide-react-native';
import { type ReactNode } from 'react';
import { ActivityIndicator, ImageBackground, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMyClub } from '@/features/clubs/api/clubs-api';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../assets/backgroundnologo.png');

type ClubIcon = typeof Trophy;

export default function ClubTabScreen() {
  const scale = useGameScale();
  const { data, isLoading } = useQuery({
    queryKey: ['my-club'],
    queryFn: getMyClub,
  });
  const club = data?.club;
  const clubName = club?.name ?? 'Bejaia FC';
  const stadiumName = club?.stadiumName ?? 'Stade de Bejaia';
  const teamOverall = club?.teamOverall ?? 0;

  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={[]} style={styles.screen}>
        <View style={[styles.topControls, { left: scale.sx(18), right: scale.sx(18), top: scale.sy(6) }]}>
          <RoundButton icon={Menu} label="Menu principal" scale={scale} />
          <RoundButton icon={Bell} label="Notifications" scale={scale} withDot />
        </View>

        <View style={[styles.content, { gap: scale.s(5), paddingBottom: scale.s(46), paddingHorizontal: scale.sx(18), paddingTop: scale.sy(3) }]}>
          <LogoTitle scale={scale} title="Club" />

          {isLoading ? (
            <Panel style={styles.loadingPanel}>
              <ActivityIndicator color="#8DFF1A" />
            </Panel>
          ) : (
            <>
              <Panel style={[styles.hero, { height: scale.s(58), paddingHorizontal: scale.s(10) }]}>
                <Crest scale={scale} title={clubName} />
                <View style={styles.heroText}>
                  <AppText numberOfLines={1} style={[styles.heroName, { fontSize: scale.fs(16), lineHeight: scale.fs(19) }]}>
                    {clubName}
                  </AppText>
                  <AppText style={[styles.heroMeta, { fontSize: scale.fs(9), lineHeight: scale.fs(12) }]}>
                    Fondé en 1964 <AppText style={styles.dot}>•</AppText> Ligue 1 Algérie
                  </AppText>
                  <AppText style={[styles.heroMeta, { fontSize: scale.fs(9), lineHeight: scale.fs(12) }]}>
                    GEN équipe {teamOverall}
                  </AppText>
                </View>
              </Panel>

              <View style={[styles.grid, { gap: scale.s(5) }]}>
                <View style={[styles.row, { gap: scale.s(5) }]}>
                  <InfoPanel scale={scale} style={styles.card}>
                    <PanelTitle icon={Shield} scale={scale} title="Informations du club" />
                    <DataRow icon={Users} label="Président" scale={scale} value="M. Karim Aït Hamouda" green />
                    <DataRow icon={Star} label="Réputation" scale={scale} value="★★★★☆" warning />
                    <DataRow icon={Users} label="Niveau club" scale={scale} value="12" green />
                    <DataRow icon={Users} label="Supporters" scale={scale} value="42 350" />
                    <DataRow icon={Home} label="Stade" scale={scale} value={stadiumName} />
                  </InfoPanel>

                  <InfoPanel scale={scale} style={styles.card}>
                    <PanelTitle icon={Euro} scale={scale} title="Finances" />
                    <DataRow label="Budget" scale={scale} value="42,5 M DZD" green />
                    <DataRow label="Solde" scale={scale} value="+8,4 M DZD" green />
                    <DataRow label="Masse salariale" scale={scale} value="82%" />
                    <DataRow label="Revenus mensuels" scale={scale} value="7,8 M DZD" />
                    <DataRow label="Dépenses mensuelles" scale={scale} value="6,3 M DZD" />
                    <MiniChart scale={scale} />
                  </InfoPanel>

                  <InfoPanel scale={scale} style={styles.card}>
                    <PanelTitle icon={Building2} scale={scale} title="Installations" />
                    <Facility label="Centre d’entrainement" scale={scale} value="4,0 ★" width="66%" />
                    <Facility label="Centre de formation" scale={scale} value="3,5 ★" width="53%" />
                    <Facility label="Recrutement" scale={scale} value="3,5 ★" width="52%" />
                    <Facility label="Analyse" scale={scale} value="4,0 ★" width="65%" />
                    <Facility label="Stade" scale={scale} value="4,5 ★" width="76%" />
                  </InfoPanel>
                </View>

                <View style={[styles.row, { gap: scale.s(5) }]}>
                  <InfoPanel scale={scale} style={styles.card}>
                    <PanelTitle icon={Home} scale={scale} title="Stade et infrastructures" />
                    <View style={styles.stadiumRow}>
                      <View style={styles.stadiumOval}>
                        <View style={styles.stadiumPitch} />
                      </View>
                      <View style={styles.stadiumText}>
                        <AppText style={[styles.greenText, { fontSize: scale.fs(10) }]}>{stadiumName}</AppText>
                        <DataRow label="Capacité" scale={scale} value="18 000" />
                        <DataRow label="Qualité pelouse" scale={scale} value="★★★★☆" warning />
                        <DataRow label="Ambiance" scale={scale} value="★★★★☆" warning />
                      </View>
                    </View>
                  </InfoPanel>

                  <InfoPanel scale={scale} style={styles.card}>
                    <PanelTitle icon={Target} scale={scale} title="Objectifs du conseil" />
                    <Progress label="Montée au classement" scale={scale} value="68%" width="68%" />
                    <Progress label="Stabilité financière" scale={scale} value="82%" width="82%" />
                    <Progress label="Développement des jeunes" scale={scale} value="60%" width="60%" />
                    <Progress label="Renforcement de l’effectif" scale={scale} value="45%" width="45%" />
                  </InfoPanel>

                  <InfoPanel scale={scale} style={styles.card}>
                    <PanelTitle icon={Trophy} scale={scale} title="Historique / Palmarès" />
                    <DataRow label="Trophées majeurs" scale={scale} value="4" />
                    <DataRow label="Saisons en Ligue 1" scale={scale} value="28" green />
                    <DataRow label="Meilleur classement" scale={scale} value="2e (2012/2013)" green />
                    <DataRow icon={Shield} label="Rival principal" scale={scale} value="JSM Béjaïa" green />
                  </InfoPanel>
                </View>
              </View>

              <View style={[styles.quickRow, { gap: scale.s(6) }]}>
                <QuickButton icon={WalletCards} scale={scale} title="Finances" subtitle="Voir le détail financier" />
                <QuickButton icon={Building2} scale={scale} title="Installations" subtitle="Gérer vos installations" />
                <QuickButton icon={Trophy} scale={scale} title="Historique" subtitle="Voir l’historique du club" />
                <QuickButton icon={Edit3} scale={scale} title="Personnaliser" subtitle="Modifier l’identité du club" />
              </View>
            </>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function LogoTitle({ scale, title }: { scale: GameScale; title: string }) {
  return (
    <View style={[styles.logoArea, { height: scale.s(42) }]}>
      <AppText style={[styles.logoMain, { fontSize: scale.fs(18), lineHeight: scale.fs(21) }]}>DZ</AppText>
      <View style={styles.logoTextBlock}>
        <AppText style={[styles.logoFootball, { fontSize: scale.fs(9), lineHeight: scale.fs(12) }]}>Football</AppText>
        <AppText style={[styles.logoYear, { fontSize: scale.fs(10), lineHeight: scale.fs(12) }]}>2026</AppText>
      </View>
      <View style={[styles.titleRow, { gap: scale.s(8) }]}>
        <View style={[styles.titleLine, { width: scale.s(32) }]} />
        <AppText style={[styles.pageTitle, { fontSize: scale.fs(16), lineHeight: scale.fs(19) }]}>{title}</AppText>
        <View style={[styles.titleLine, { width: scale.s(32) }]} />
      </View>
    </View>
  );
}

function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

function InfoPanel({ children, scale, style }: { children: ReactNode; scale: GameScale; style?: StyleProp<ViewStyle> }) {
  return <Panel style={[{ gap: scale.s(3), padding: scale.s(7) }, style]}>{children}</Panel>;
}

function PanelTitle({ icon: Icon, scale, title }: { icon: ClubIcon; scale: GameScale; title: string }) {
  return (
    <View style={styles.panelTitleRow}>
      <Icon color="#EAF3FF" size={scale.s(13)} strokeWidth={2.5} />
      <AppText style={[styles.panelTitle, { fontSize: scale.fs(10), lineHeight: scale.fs(13) }]}>{title}</AppText>
    </View>
  );
}

function DataRow({ green, icon: Icon, label, scale, value, warning }: { green?: boolean; icon?: ClubIcon; label: string; scale: GameScale; value: string; warning?: boolean }) {
  return (
    <View style={[styles.dataRow, { minHeight: scale.s(19) }]}>
      {Icon ? <Icon color="#EAF3FF" size={scale.s(11)} strokeWidth={2.4} /> : <View style={{ width: scale.s(11) }} />}
      <AppText style={[styles.dataLabel, { fontSize: scale.fs(9), lineHeight: scale.fs(12) }]}>{label}</AppText>
      <AppText style={[styles.dataValue, green && styles.greenText, warning && styles.starText, { fontSize: scale.fs(9), lineHeight: scale.fs(12) }]}>
        {value}
      </AppText>
    </View>
  );
}

function Crest({ scale, title }: { scale: GameScale; title: string }) {
  return (
    <View style={[styles.crest, { height: scale.s(48), width: scale.s(42) }]}>
      <AppText style={[styles.crestTop, { fontSize: scale.fs(8) }]}>{title.slice(0, 6)}</AppText>
      <Shield color="#F7D57A" size={scale.s(18)} strokeWidth={2.5} />
      <AppText style={[styles.crestBottom, { fontSize: scale.fs(9) }]}>FC</AppText>
    </View>
  );
}

function Facility({ label, scale, value, width }: { label: string; scale: GameScale; value: string; width: `${number}%` }) {
  return (
    <View style={[styles.facilityRow, { minHeight: scale.s(19) }]}>
      <Home color="#EAF3FF" size={scale.s(11)} strokeWidth={2.4} />
      <AppText numberOfLines={1} style={[styles.dataLabel, { fontSize: scale.fs(9) }]}>{label}</AppText>
      <View style={styles.track}><View style={[styles.fill, { width }]} /></View>
      <AppText style={[styles.greenText, { fontSize: scale.fs(10), fontWeight: '900' }]}>{value}</AppText>
    </View>
  );
}

function Progress({ label, scale, value, width }: { label: string; scale: GameScale; value: string; width: `${number}%` }) {
  return (
    <View style={[styles.progressRow, { minHeight: scale.s(21) }]}>
      <AppText style={[styles.dataLabel, { fontSize: scale.fs(9) }]}>{label}</AppText>
      <View style={styles.progressTrack}><View style={[styles.fill, { width }]} /></View>
      <AppText style={[styles.dataValue, { fontSize: scale.fs(9) }]}>{value}</AppText>
    </View>
  );
}

function MiniChart({ scale }: { scale: GameScale }) {
  return (
    <View style={[styles.chart, { height: scale.s(30) }]}>
      {[22, 40, 31, 43, 30, 24, 35, 47, 51, 45, 48, 61, 57, 72].map((height, index) => (
        <View key={index} style={[styles.chartBar, { height: `${height}%` }]} />
      ))}
    </View>
  );
}

function QuickButton({ icon: Icon, scale, subtitle, title }: { icon: ClubIcon; scale: GameScale; subtitle: string; title: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} style={styles.quickButton}>
      <Icon color="#EAF3FF" size={scale.s(18)} strokeWidth={2.4} />
      <View style={styles.quickText}>
        <AppText style={[styles.quickTitle, { fontSize: scale.fs(10) }]}>{title}</AppText>
        <AppText style={[styles.quickSubtitle, { fontSize: scale.fs(8) }]}>{subtitle}</AppText>
      </View>
      <ChevronRight color="#EAF3FF" size={scale.s(16)} strokeWidth={2.5} />
    </Pressable>
  );
}

function RoundButton({ icon: Icon, label, scale, withDot }: { icon: ClubIcon; label: string; scale: GameScale; withDot?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={[styles.roundButton, { height: scale.s(30), width: scale.s(30) }]}>
      <Icon color="#EAF3FF" size={scale.s(16)} strokeWidth={2.5} />
      {withDot && <View style={[styles.notificationDot, { height: scale.s(7), width: scale.s(7) }]} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,5,15,0.35)' },
  background: { flex: 1 },
  card: { flex: 1, minWidth: 0 },
  chart: { alignItems: 'flex-end', flexDirection: 'row', gap: 2, marginTop: 2 },
  chartBar: { backgroundColor: '#8DFF1A', borderRadius: 2, flex: 1, opacity: 0.82 },
  content: { flex: 1, height: '100%', overflow: 'hidden', width: '100%' },
  crest: { alignItems: 'center', backgroundColor: 'rgba(5,32,58,0.92)', borderColor: '#D7B46E', borderRadius: 8, borderWidth: 2, justifyContent: 'center' },
  crestBottom: { color: '#EAF3FF', fontWeight: '900', lineHeight: 11 },
  crestTop: { color: '#FFFFFF', fontWeight: '900', lineHeight: 10, textTransform: 'uppercase' },
  dataLabel: { color: '#EAF3FF', flex: 1, fontWeight: '700' },
  dataRow: { alignItems: 'center', borderTopColor: 'rgba(145,185,225,0.15)', borderTopWidth: 1, flexDirection: 'row', gap: 7 },
  dataValue: { color: '#FFFFFF', fontWeight: '800', textAlign: 'right' },
  dot: { color: '#8DFF1A', fontWeight: '900' },
  facilityRow: { alignItems: 'center', borderTopColor: 'rgba(145,185,225,0.15)', borderTopWidth: 1, flexDirection: 'row', gap: 7 },
  fill: { backgroundColor: '#8DFF1A', borderRadius: 999, height: '100%' },
  greenText: { color: '#8DFF1A', fontWeight: '900' },
  grid: { flex: 1, minHeight: 0 },
  hero: { alignItems: 'center', flexDirection: 'row', gap: 12, flexShrink: 0 },
  heroMeta: { color: '#C4D3E4', fontWeight: '700' },
  heroName: { color: '#FFFFFF', fontWeight: '900' },
  heroText: { flex: 1, minWidth: 0 },
  loadingPanel: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  logoArea: { alignItems: 'center', flexShrink: 0, justifyContent: 'center' },
  logoFootball: { color: '#FFFFFF', fontStyle: 'italic', fontWeight: '900' },
  logoMain: { color: '#FFFFFF', fontStyle: 'italic', fontWeight: '900', marginBottom: -4, textShadowColor: 'rgba(255,255,255,0.35)', textShadowRadius: 6 },
  logoTextBlock: { alignItems: 'center', marginTop: -12, transform: [{ translateX: 32 }] },
  logoYear: { color: '#8DFF1A', fontWeight: '900', marginTop: -4 },
  notificationDot: { backgroundColor: '#8DFF1A', borderColor: '#DDFBCB', borderRadius: 999, borderWidth: 1, position: 'absolute', right: 8, top: 7 },
  pageTitle: { color: '#FFFFFF', fontWeight: '900' },
  panel: { backgroundColor: 'rgba(4,21,36,0.84)', borderColor: 'rgba(145,185,225,0.56)', borderRadius: 8, borderWidth: 1 },
  panelTitle: { color: '#FFFFFF', fontWeight: '900' },
  panelTitleRow: { alignItems: 'center', borderBottomColor: 'rgba(145,185,225,0.18)', borderBottomWidth: 1, flexDirection: 'row', gap: 7, paddingBottom: 3 },
  progressRow: { alignItems: 'center', borderTopColor: 'rgba(145,185,225,0.15)', borderTopWidth: 1, flexDirection: 'row', gap: 7 },
  progressTrack: { backgroundColor: 'rgba(145,185,225,0.25)', borderRadius: 999, height: 4, overflow: 'hidden', width: 90 },
  quickButton: { alignItems: 'center', backgroundColor: 'rgba(4,21,36,0.84)', borderColor: 'rgba(145,185,225,0.56)', borderRadius: 8, borderWidth: 1, flex: 1, flexDirection: 'row', gap: 8, minHeight: 31, paddingHorizontal: 8 },
  quickRow: { flexDirection: 'row', flexShrink: 0 },
  quickSubtitle: { color: '#AFC7D8', fontWeight: '700', lineHeight: 10 },
  quickText: { flex: 1, minWidth: 0 },
  quickTitle: { color: '#FFFFFF', fontWeight: '900', lineHeight: 12 },
  roundButton: { alignItems: 'center', backgroundColor: 'rgba(4,21,36,0.7)', borderColor: 'rgba(220,235,255,0.46)', borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  row: { flex: 1, flexDirection: 'row', minHeight: 0 },
  screen: { flex: 1, overflow: 'hidden' },
  stadiumOval: { alignItems: 'center', backgroundColor: 'rgba(145,185,225,0.18)', borderColor: 'rgba(220,235,255,0.45)', borderRadius: 999, borderWidth: 2, height: 68, justifyContent: 'center', width: 112 },
  stadiumPitch: { backgroundColor: 'rgba(8,125,53,0.75)', borderColor: '#D7B46E', borderRadius: 999, borderWidth: 1, height: 36, width: 70 },
  stadiumRow: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: 10 },
  stadiumText: { flex: 1, minWidth: 0 },
  starText: { color: '#FFB020', fontWeight: '900' },
  titleLine: { backgroundColor: '#8DFF1A', height: 1 },
  titleRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginTop: -2 },
  topControls: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', position: 'absolute', zIndex: 3 },
  track: { backgroundColor: 'rgba(145,185,225,0.25)', borderRadius: 999, height: 4, overflow: 'hidden', width: 70 },
});
