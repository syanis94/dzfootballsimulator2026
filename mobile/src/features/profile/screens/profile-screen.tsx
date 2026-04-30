import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  Bell,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  CircleHelp,
  Cloud,
  Flag,
  Languages,
  LockKeyhole,
  LogOut,
  Mail,
  MonitorSmartphone,
  Music,
  Pencil,
  Shield,
  Settings,
  Star,
  Trophy,
  TrendingUp,
  User,
  Volume2,
} from 'lucide-react-native';
import { type PropsWithChildren } from 'react';
import {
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
import { getCurrentUser } from '@/features/auth/api/auth-api';
import { getMyClub } from '@/features/clubs/api/clubs-api';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');

type ProfileIcon = typeof User;

type HudPanelProps = PropsWithChildren<{
  scale: GameScale;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}>;

const preferenceRows = [
  { icon: Bell, label: 'Notifications', value: 'Activées' },
  { icon: Music, label: 'Musique', value: 'Activée' },
  { icon: Volume2, label: 'Effets sonores', value: 'Activés' },
];

const achievements = [
  { date: '12/09/2026', title: 'Invaincu', subtitle: 'Réaliser 5 matchs sans défaite' },
  { date: '05/09/2026', title: 'Débuts prometteurs', subtitle: 'Gagner 3 matchs consécutifs' },
  { date: '28/08/2026', title: 'Recruteur averti', subtitle: 'Signer 5 joueurs' },
];

function textStyle(scale: GameScale, size: number, extra?: StyleProp<TextStyle>) {
  return [{ fontSize: scale.fs(size), lineHeight: scale.fs(size + 3) }, extra];
}

function formatFrenchDate(value: string | undefined) {
  if (!value) {
    return '15 Août 2026';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '15 Août 2026';
  }

  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
    .format(date)
    .replace(/(^|\s)\p{L}/u, (match) => match.toUpperCase());
}

function HudPanel({ children, scale, style, testID }: HudPanelProps) {
  return (
    <View
      testID={testID}
      style={[
        styles.panel,
        {
          borderRadius: scale.s(7),
          padding: scale.s(6),
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function ProfileScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const { data: userData } = useQuery({
    queryKey: ['current-user'],
    queryFn: getCurrentUser,
  });
  const { data: clubData } = useQuery({
    queryKey: ['my-club'],
    queryFn: getMyClub,
  });
  const user = userData?.user;
  const club = clubData?.club;
  const managerName = user?.managerName ?? 'Manager DZ';
  const email = user?.email ?? 'Non lié';
  const registrationDate = formatFrenchDate(user?.createdAt);
  const clubName = club?.name ?? 'Club non créé';
  const clubLine = club ? `${club.wilaya} • ${club.city}` : 'Aucun club';
  const stadiumLine = club?.stadiumName ?? 'Stade non défini';
  const isGuest = user?.type === 'GUEST';
  const accountRows = [
    { icon: User, label: "Nom d'utilisateur", value: managerName },
    { icon: Mail, label: 'Email', value: email },
    { icon: Shield, label: 'Club', value: clubName },
    { icon: Flag, label: 'Pays', value: 'Algérie  🇩🇿' },
    { icon: Languages, label: 'Langue', value: 'Français' },
    { icon: CircleDollarSign, label: 'Devise', value: 'DZD (Dinar Algérien)' },
    { icon: CalendarDays, label: "Date d'inscription", value: registrationDate },
  ];

  const logout = async () => {
    await authTokenStorage.remove();
    queryClient.clear();
    router.replace('/login');
  };

  return (
    <ImageBackground
      testID="profile-background"
      resizeMode="cover"
      source={stadiumBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={[]} style={styles.screen}>
        <View
          testID="profile-content"
          style={[
            styles.content,
            {
              gap: scale.s(5),
              paddingBottom: scale.s(49),
              paddingHorizontal: scale.sx(16),
              paddingTop: scale.sy(6),
            },
          ]}>
          <View style={[styles.header, { height: scale.s(48) }]}>
            <View style={[styles.headerLeft, { gap: scale.s(7) }]}>
              <RoundButton icon={Settings} label="Réglages" onPress={() => router.push('/settings')} scale={scale} />
              <View>
                <AppText style={textStyle(scale, 17, styles.headerTitle)}>Profil</AppText>
                <AppText style={textStyle(scale, 9, styles.headerSubtitle)}>
                  Gérez vos informations et paramètres
                </AppText>
              </View>
            </View>
            <RoundButton dot icon={Bell} label="Notifications" scale={scale} />
          </View>

          <View style={[styles.mainGrid, { gap: scale.s(6) }]}>
            <HudPanel scale={scale} style={[styles.leftPanel, { gap: scale.s(5) }]}>
              <View style={[styles.identityBlock, { gap: scale.s(8), minHeight: scale.s(84) }]}>
                <View
                  style={[
                    styles.avatar,
                    {
                      borderRadius: scale.s(38),
                      height: scale.s(76),
                      width: scale.s(76),
                    },
                  ]}>
                  <View style={[styles.avatarInner, { borderRadius: scale.s(38) }]}>
                    <User color="#071421" fill="#071421" size={scale.s(50)} strokeWidth={1.6} />
                  </View>
                  <View
                    style={[
                      styles.cameraBadge,
                      {
                        borderRadius: scale.s(10),
                        bottom: scale.s(-1),
                        height: scale.s(20),
                        right: scale.s(-1),
                        width: scale.s(20),
                      },
                    ]}>
                    <Camera color="#DCE8F6" size={scale.s(10)} />
                  </View>
                </View>
                <View style={[styles.managerInfo, { gap: scale.s(4) }]}>
                  <AppText numberOfLines={1} style={textStyle(scale, 15, styles.managerName)}>
                    {managerName}
                  </AppText>
                  <AppText style={textStyle(scale, 10, styles.roleText)}>Entraîneur</AppText>
                  <SmallInfo icon={Shield} label={clubName} scale={scale} />
                  <SmallInfo icon={Trophy} label={clubLine} scale={scale} />
                  <SmallInfo icon={CalendarDays} label={`Depuis le ${registrationDate}`} scale={scale} />
                  <SmallInfo icon={Flag} label={stadiumLine} scale={scale} />
                </View>
              </View>

              <View style={[styles.levelCard, { borderRadius: scale.s(6), minHeight: scale.s(43), padding: scale.s(6) }]}>
                <AppText style={textStyle(scale, 8, styles.mutedText)}>Niveau Manager</AppText>
                <View style={[styles.levelBadge, { height: scale.s(42), width: scale.s(36) }]}>
                  <AppText style={textStyle(scale, 17, styles.levelNumber)}>12</AppText>
                </View>
                <View>
                  <AppText style={textStyle(scale, 8, styles.mutedText)}>Expérience</AppText>
                  <AppText style={textStyle(scale, 9, styles.greenStrong)}>3250 / 5000 XP</AppText>
                </View>
              </View>

              <ScrollView
                testID="profile-career-scroll"
                contentContainerStyle={[styles.careerScrollContent, { gap: scale.s(5), paddingBottom: scale.s(3) }]}
                showsVerticalScrollIndicator
                style={styles.careerScroll}>
                <View style={[styles.section, { gap: scale.s(4) }]}>
                  <AppText style={textStyle(scale, 10, styles.sectionTitle)}>Statistiques de carrière</AppText>
                  <View style={[styles.statsGrid, { gap: scale.s(3) }]}>
                    <StatCard icon={Trophy} label="Matchs joués" scale={scale} value="12" />
                    <StatCard icon={TrendingUp} label="Bilan" scale={scale} value="4V - 1N - 1D" />
                    <StatCard icon={Trophy} label="Trophées" scale={scale} value="3" />
                    <StatCard icon={Star} label="Taux de victoire" scale={scale} value="78%" />
                  </View>
                </View>

                <View style={[styles.section, { gap: scale.s(4) }]}>
                  <AppText style={textStyle(scale, 10, styles.sectionTitle)}>Dernières réalisations</AppText>
                  <View style={styles.achievementList}>
                    {achievements.map((achievement) => (
                      <AchievementRow key={achievement.title} achievement={achievement} scale={scale} />
                    ))}
                  </View>
                </View>
              </ScrollView>
            </HudPanel>

            <View style={[styles.middleColumn, { gap: scale.s(5) }]}>
              <HudPanel scale={scale} style={[styles.infoPanel, { gap: scale.s(5) }]} testID="profile-account-panel">
                <PanelTitle title="Informations du compte" scale={scale} />
                <View style={styles.rowGroup}>
                  {accountRows.map((row) => (
                    <InfoRow key={row.label} {...row} scale={scale} />
                  ))}
                </View>
              </HudPanel>

              <HudPanel
                scale={scale}
                style={[styles.preferencesPanel, { gap: scale.s(5) }]}
                testID="profile-preferences-panel">
                <PanelTitle title="Préférences" scale={scale} />
                <View style={styles.rowGroup}>
                  {preferenceRows.map((row) => (
                    <InfoRow key={row.label} accent {...row} scale={scale} />
                  ))}
                </View>
              </HudPanel>
            </View>

            <View style={[styles.rightColumn, { gap: scale.s(5) }]}>
              <HudPanel scale={scale} style={[styles.securityPanel, { gap: scale.s(6) }]}>
                <PanelTitle title="Sécurité" scale={scale} />
                {isGuest ? (
                  <SecurityRow icon={Mail} label="Lier ce compte à un email" scale={scale} value="Mode invité" valueTone="#8DFF1A" />
                ) : (
                  <SecurityRow icon={LockKeyhole} label="Mot de passe" scale={scale} value="********" />
                )}
                <SecurityRow icon={Cloud} label="Sauvegarde cloud" scale={scale} value="Activée" valueTone="#8DFF1A" />
              </HudPanel>

              <HudPanel scale={scale} style={styles.actionsPanel}>
                <ScrollView
                  testID="profile-actions-scroll"
                  contentContainerStyle={[styles.actionsScrollContent, { gap: scale.s(7), paddingBottom: scale.s(2) }]}
                  showsVerticalScrollIndicator={false}>
                  <ActionButton icon={Pencil} label="Modifier le profil" scale={scale} />
                  <ActionButton icon={MonitorSmartphone} label="Gestion des appareils" scale={scale} />
                  <ActionButton icon={CircleHelp} label="Aide & Support" scale={scale} />
                  <ActionButton danger icon={LogOut} label="Se déconnecter" onPress={logout} scale={scale} />
                </ScrollView>
              </HudPanel>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function RoundButton({
  dot,
  icon: Icon,
  label,
  onPress,
  scale,
}: {
  dot?: boolean;
  icon: ProfileIcon;
  label: string;
  onPress?: () => void;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.roundButton,
        {
          borderRadius: scale.s(17),
          height: scale.s(34),
          opacity: pressed ? 0.72 : 1,
          width: scale.s(34),
        },
      ]}>
      <Icon color="#F2F7FF" size={scale.s(18)} strokeWidth={2.5} />
      {dot && <View style={[styles.notificationDot, { height: scale.s(7), right: scale.s(1), top: scale.s(1), width: scale.s(7) }]} />}
    </Pressable>
  );
}

function PanelTitle({ scale, title }: { scale: GameScale; title: string }) {
  return <AppText style={textStyle(scale, 10, styles.panelTitle)}>{title}</AppText>;
}

function SmallInfo({ icon: Icon, label, scale }: { icon: ProfileIcon; label: string; scale: GameScale }) {
  return (
    <View style={[styles.smallInfo, { gap: scale.s(5) }]}>
      <Icon color="#DCE8F6" size={scale.s(11)} strokeWidth={2.3} />
      <AppText numberOfLines={1} style={textStyle(scale, 8, styles.smallInfoText)}>
        {label}
      </AppText>
    </View>
  );
}

function StatCard({
  icon: Icon,
  label,
  scale,
  value,
}: {
  icon: ProfileIcon;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.statCard, { borderRadius: scale.s(5), minHeight: scale.s(48), padding: scale.s(4) }]}>
      <Icon color="#EAF3FF" size={scale.s(15)} strokeWidth={2.3} />
      <AppText numberOfLines={1} style={textStyle(scale, 11, styles.statValue)}>
        {value}
      </AppText>
      <AppText numberOfLines={1} style={textStyle(scale, 7, styles.statLabel)}>
        {label}
      </AppText>
    </View>
  );
}

function AchievementRow({
  achievement,
  scale,
}: {
  achievement: { date: string; subtitle: string; title: string };
  scale: GameScale;
}) {
  return (
    <View style={[styles.achievementRow, { minHeight: scale.s(36), paddingHorizontal: scale.s(5) }]}>
      <View style={[styles.achievementIcon, { borderRadius: scale.s(8), height: scale.s(25), width: scale.s(25) }]}>
        <Shield color="#0D2B11" fill="#8DFF1A" size={scale.s(17)} strokeWidth={2.2} />
      </View>
      <View style={styles.achievementText}>
        <AppText numberOfLines={1} style={textStyle(scale, 8, styles.achievementTitle)}>
          {achievement.title}
        </AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.mutedText)}>
          {achievement.subtitle}
        </AppText>
      </View>
      <AppText style={textStyle(scale, 7, styles.achievementDate)}>{achievement.date}</AppText>
      <CheckCircle2 color="#8DFF1A" size={scale.s(13)} strokeWidth={2.6} />
    </View>
  );
}

function InfoRow({
  accent,
  icon: Icon,
  label,
  scale,
  value,
}: {
  accent?: boolean;
  icon: ProfileIcon;
  label: string;
  scale: GameScale;
  value: string;
}) {
  return (
    <View style={[styles.infoRow, { minHeight: scale.s(22), paddingHorizontal: scale.s(5) }]}>
      <Icon color="#DCE8F6" size={scale.s(11)} strokeWidth={2.4} />
      <AppText numberOfLines={1} style={textStyle(scale, 8, styles.infoLabel)}>
        {label}
      </AppText>
      <AppText numberOfLines={1} style={textStyle(scale, 8, accent ? styles.infoValueAccent : styles.infoValue)}>
        {value}
      </AppText>
      <ChevronRight color="#9FB8CA" size={scale.s(11)} strokeWidth={2.4} />
    </View>
  );
}

function SecurityRow({
  icon: Icon,
  label,
  scale,
  value,
  valueTone,
}: {
  icon?: ProfileIcon;
  label: string;
  scale: GameScale;
  value: string;
  valueTone?: string;
}) {
  return (
    <View style={[styles.securityRow, { minHeight: scale.s(44), paddingHorizontal: scale.s(5) }]}>
      {Icon ? (
        <Icon color="#DCE8F6" size={scale.s(15)} strokeWidth={2.4} />
      ) : null}
      <View style={styles.securityText}>
        <AppText style={textStyle(scale, 9, styles.securityLabel)}>{label}</AppText>
        <AppText style={textStyle(scale, 8, [styles.securityValue, valueTone ? { color: valueTone } : undefined])}>
          {value}
        </AppText>
      </View>
      <ChevronRight color="#DCE8F6" size={scale.s(13)} strokeWidth={2.4} />
    </View>
  );
}

function ActionButton({
  danger,
  icon: Icon,
  label,
  onPress,
  scale,
}: {
  danger?: boolean;
  icon: ProfileIcon;
  label: string;
  onPress?: () => void;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        danger && styles.dangerButton,
        {
          borderRadius: scale.s(5),
          minHeight: scale.s(36),
          opacity: pressed ? 0.72 : 1,
          paddingHorizontal: scale.s(8),
        },
      ]}>
      <Icon color={danger ? '#FF6B6B' : '#EAF3FF'} size={scale.s(14)} strokeWidth={2.4} />
      <AppText style={textStyle(scale, 9, danger ? styles.dangerActionText : styles.actionText)}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  achievementDate: {
    color: '#D5DFEA',
    minWidth: 50,
    textAlign: 'right',
  },
  achievementIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.16)',
    justifyContent: 'center',
  },
  achievementList: {
    borderColor: 'rgba(120,210,255,0.16)',
    borderRadius: 6,
    borderWidth: 1,
    overflow: 'hidden',
  },
  achievementRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(120,210,255,0.14)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 5,
  },
  achievementText: {
    flex: 1,
  },
  achievementTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  actionButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(10,34,54,0.72)',
    borderColor: 'rgba(120,210,255,0.28)',
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
  },
  actionText: {
    color: '#F4F8FF',
    fontWeight: '800',
  },
  actionsPanel: {
    flex: 1.12,
    paddingVertical: 6,
  },
  actionsScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: 'rgba(178,201,220,0.38)',
    borderColor: 'rgba(222,242,255,0.42)',
    borderWidth: 1.5,
    justifyContent: 'center',
    overflow: 'visible',
  },
  avatarInner: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,5,15,0.42)',
  },
  background: {
    backgroundColor: '#020914',
    flex: 1,
  },
  cameraBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,19,33,0.92)',
    borderColor: 'rgba(222,242,255,0.36)',
    borderWidth: 1,
    justifyContent: 'center',
    position: 'absolute',
    zIndex: 3,
  },
  careerScroll: {
    flex: 1,
  },
  careerScrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    height: '100%',
    overflow: 'hidden',
    width: '100%',
  },
  dangerActionText: {
    color: '#FF6B6B',
    fontWeight: '900',
  },
  dangerButton: {
    backgroundColor: 'rgba(50,10,18,0.55)',
    borderColor: 'rgba(255,75,75,0.42)',
  },
  greenStrong: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  headerLeft: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  headerSubtitle: {
    color: '#D0DEEA',
    fontWeight: '600',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  identityBlock: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  infoLabel: {
    color: '#F3F7FF',
    flex: 1,
    fontWeight: '800',
  },
  infoPanel: {
    flex: 1.38,
  },
  infoRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(120,210,255,0.14)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 6,
  },
  infoValue: {
    color: '#D8E6F4',
    flex: 0.88,
    fontWeight: '600',
  },
  infoValueAccent: {
    color: '#8DFF1A',
    flex: 0.88,
    fontWeight: '800',
  },
  leftPanel: {
    flex: 1.05,
  },
  levelBadge: {
    alignItems: 'center',
    borderColor: '#8DFF1A',
    borderRadius: 4,
    borderWidth: 2,
    justifyContent: 'center',
  },
  levelCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,25,42,0.58)',
    borderColor: 'rgba(120,210,255,0.18)',
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  levelNumber: {
    color: '#F7FBFF',
    fontWeight: '900',
  },
  mainGrid: {
    flex: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  managerInfo: {
    flex: 1,
  },
  managerName: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  middleColumn: {
    flex: 1.14,
  },
  mutedText: {
    color: '#B9CADB',
    fontWeight: '600',
  },
  notificationDot: {
    backgroundColor: '#8DFF1A',
    borderColor: '#CFFFB5',
    borderRadius: 999,
    borderWidth: 1,
    position: 'absolute',
  },
  panel: {
    backgroundColor: 'rgba(2,20,35,0.78)',
    borderColor: 'rgba(120,210,255,0.25)',
    borderWidth: 1,
    shadowColor: '#041526',
    shadowOffset: { height: 6, width: 0 },
    shadowOpacity: 0.44,
    shadowRadius: 14,
  },
  panelTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  preferencesPanel: {
    flex: 0.58,
  },
  rightColumn: {
    flex: 0.7,
  },
  roleText: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  roundButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,20,34,0.66)',
    borderColor: 'rgba(221,239,255,0.38)',
    borderWidth: 1,
    justifyContent: 'center',
  },
  rowGroup: {
    borderColor: 'rgba(120,210,255,0.14)',
    borderRadius: 6,
    borderWidth: 1,
    overflow: 'hidden',
  },
  screen: {
    flex: 1,
  },
  section: {
    borderTopColor: 'rgba(120,210,255,0.18)',
    borderTopWidth: 1,
    paddingTop: 5,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  securityLabel: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  securityPanel: {
    flex: 0.72,
  },
  securityRow: {
    alignItems: 'center',
    borderBottomColor: 'rgba(120,210,255,0.14)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 8,
  },
  securityText: {
    flex: 1,
  },
  securityValue: {
    color: '#B8C8D8',
    fontWeight: '700',
  },
  smallInfo: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  smallInfoText: {
    color: '#EAF3FF',
    fontWeight: '700',
  },
  statCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(3,21,36,0.72)',
    borderColor: 'rgba(120,210,255,0.18)',
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
  },
  statLabel: {
    color: '#D7E3EF',
    fontWeight: '700',
    textAlign: 'center',
  },
  statValue: {
    color: '#8DFF1A',
    fontWeight: '900',
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
  },
});
