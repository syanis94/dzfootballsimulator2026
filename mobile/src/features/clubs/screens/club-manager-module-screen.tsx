import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  ArrowLeft,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Handshake,
  Mail,
  Medal,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  UsersRound,
  X,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ImageBackground, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMyClub, type Club } from '@/features/clubs/api/clubs-api';
import { getMySeason, type MySeason } from '@/features/competitions/api/competitions-api';
import { getMyClubFacilities, type FacilitiesOffice } from '@/features/facilities/api/facilities-api';
import { getMyClubFinance, type FinanceOffice } from '@/features/finances/api/finances-api';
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
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';
import { GAME_TAB_BAR_RESERVED_SPACE } from '@/shared/navigation/tab-bar-metrics';

const backgroundImage = require('../../../../assets/backgroundnologo.png');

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
    description: 'Salaires, prolongations, clauses, primes et priorités de renouvellement.',
    eyebrow: 'Contrats',
    icon: Handshake,
    kind: 'contracts',
    title: 'Négociation contrat',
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
    }
  };

  return (
    <ImageBackground resizeMode="cover" source={backgroundImage} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={[]} style={[styles.screen, { paddingBottom: GAME_TAB_BAR_RESERVED_SPACE }]}>
        <View style={[styles.content, { gap: scale.s(8), paddingHorizontal: scale.sx(34), paddingTop: scale.sy(8) }]}>
          <ManagerHeader config={config} scale={scale} />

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
        {section.rows.map((row) => {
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
                key={`${section.title}-${row.label}`}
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
            <View key={`${section.title}-${row.label}`} style={styles.detailRow}>
              {rowContent}
            </View>
          );
        })}
      </View>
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
  const choices = item ? getInboxResponseChoices(item.category) : [];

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
                    key={choice.action}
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
  const budgetMinor = data.finance?.accounting.budgetMinor ?? data.club?.economySummary?.budgetMinor ?? data.club?.budgetMinor ?? 0;
  const prospects = [...(data.squad?.players ?? [])].sort((a, b) => b.potential - a.potential).slice(0, 4);

  return {
    clubName: data.club?.name ?? 'Mon club',
    metrics: [
      { detail: 'enveloppe actuelle', label: 'Budget recrutement', value: formatCompactMoney(budgetMinor) },
      { detail: 'à garder bas', label: 'Pression transfert', value: `${data.club?.economySummary?.transferPressure ?? 0}%` },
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
  const standing = getCurrentStanding(data.season);
  const nextMatch = data.season?.nextMatch;
  const form = data.season?.recentForm.join(' ') || 'Aucune';

  return {
    clubName: data.club?.name ?? 'Mon club',
    metrics: [
      { detail: data.season?.division.name ?? 'championnat', label: 'Classement', value: standing ? formatOrdinal(standing.position) : '-' },
      { detail: 'total championnat', label: 'Points', value: String(standing?.points ?? 0) },
      { detail: 'derniers matchs', label: 'Forme', value: form },
    ],
    sections: [
      {
        rows: [
          { detail: 'monter au classement', label: 'Championnat', value: standing && standing.position <= 3 ? 'En course' : 'A relancer' },
          { detail: 'objectif régional', label: 'Coupe Wilaya', value: 'A jouer' },
          { detail: 'parcours national', label: "Coupe d'Algérie", value: 'A préparer' },
        ],
        title: 'Objectifs trophées',
      },
      {
        rows: [
          { detail: data.season?.division.name ?? 'division', label: 'Championnat', value: standing ? formatOrdinal(standing.position) : '-' },
          { detail: 'écart buts', label: 'Différence', value: formatSignedNumber(standing?.goalDifference ?? 0) },
          { detail: 'journée actuelle', label: 'Journée', value: String(data.season?.currentMatchday ?? 1) },
        ],
        title: 'Championnat',
      },
      {
        rows: [
          { detail: nextMatch?.competitionType === 'WILAYA_CUP' ? 'prochain match' : 'calendrier coupe', label: 'Coupe Wilaya', value: 'Surveiller' },
          { detail: 'tirage à venir', label: 'Coupe secteur', value: 'A venir' },
          { detail: 'objectif long terme', label: 'Coupe nationale', value: 'Ambition' },
        ],
        title: 'Coupes',
      },
      {
        rows: [
          { detail: 'titres enregistrés', label: 'Championnat gagné', value: '0' },
          { detail: 'coupes enregistrées', label: 'Coupes gagnées', value: '0' },
          { detail: data.season?.season.name ?? 'Saison active', label: 'Historique', value: 'En cours' },
        ],
        title: 'Historique',
      },
    ],
  };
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

function getInboxResponseChoices(category: ManagerInboxCategory): InboxResponseChoice[] {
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
      return [
        { action: 'OPEN_NEGOTIATION', label: 'Renouveler' },
        { action: 'ARCHIVE', label: 'Plus tard' },
      ];
    case 'PRESS':
      return [{ action: 'ARCHIVE', label: 'Aller à la conférence', navigate: true }];
    case 'FRIENDLY':
    case 'SOCIAL':
      return [{ action: 'ARCHIVE', label: 'Répondre' }];
    case 'NEWS':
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

function needsFinance(kind: ManagerModuleKind) {
  return ['contracts', 'finance', 'statistics', 'transfers'].includes(kind);
}

function needsSquad(kind: ManagerModuleKind) {
  return ['contracts', 'statistics', 'transfers'].includes(kind);
}

function needsSeason(kind: ManagerModuleKind) {
  return ['achievements', 'mail', 'statistics', 'trophies'].includes(kind);
}

function needsFacilities(kind: ManagerModuleKind) {
  return ['achievements', 'statistics'].includes(kind);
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
    RW: 'AD',
    ST: 'BU',
  };
  return labels[position] ?? position;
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
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,8,18,0.42)' },
  background: { flex: 1 },
  backButton: { alignItems: 'center', backgroundColor: 'rgba(3,18,30,0.78)', borderColor: 'rgba(220,235,255,0.45)', borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  clubChip: { backgroundColor: 'rgba(4,20,34,0.78)', borderRadius: 999, borderWidth: 1, maxWidth: 170 },
  clubChipText: { fontWeight: '900' },
  content: { flex: 1, width: '100%' },
  detailLabel: { color: '#FFFFFF', fontWeight: '900' },
  detailRow: { alignItems: 'center', borderBottomColor: 'rgba(145,185,225,0.12)', borderBottomWidth: 1, flexDirection: 'row', gap: 8, minHeight: 25, paddingBottom: 4 },
  detailRowPressable: { borderColor: 'rgba(99,214,255,0.26)', borderRadius: 6, borderWidth: 1, paddingHorizontal: 5, paddingTop: 4 },
  detailSub: { color: '#AFC0D0', fontWeight: '700' },
  detailText: { flex: 1, minWidth: 0 },
  detailValue: { fontWeight: '900', maxWidth: 118, textAlign: 'right' },
  eyebrow: { fontWeight: '900', textTransform: 'uppercase' },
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
});
