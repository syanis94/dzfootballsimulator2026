import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import {
  Bell,
  CheckCircle2,
  FileText,
  Gamepad2,
  Globe,
  Heart,
  MessageCircle,
  Newspaper,
  PlayCircle,
  Send,
  ShieldAlert,
  TrendingUp,
  Users,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import {
  emptyManagerInbox,
  getManagerInbox,
  markManagerInboxRead,
  respondToManagerInboxMessage,
  type ManagerInbox,
  type ManagerInboxCategory,
  type ManagerInboxItem,
  type ManagerInboxResponseAction,
  type ManagerInboxResponseEffect,
} from '@/features/notifications/manager-inbox-api';
import { AppText } from '@/shared/components/app-text';
import { GameTopButton } from '@/shared/components/game-top-controls';
import type { GameScale } from '@/shared/layout/game-scale';

type ManagerNotificationsButtonProps = {
  iconSize?: number;
  scale: GameScale;
  size?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

type TabKey = 'all' | 'joueurs' | 'contrats' | 'presse' | 'social' | 'ligue';

const TAB_DEFINITIONS: { categories: ManagerInboxCategory[] | null; key: TabKey; label: string }[] = [
  { categories: null, key: 'all', label: 'Tout' },
  { categories: ['PLAYER_MORALE', 'PLAYER_STARTING', 'PLAYER_RAISE', 'DISCIPLINE', 'TEAM_MORALE'], key: 'joueurs', label: 'Joueurs' },
  { categories: ['CONTRACT'], key: 'contrats', label: 'Contrats' },
  { categories: ['PRESS'], key: 'presse', label: 'Presse' },
  { categories: ['SOCIAL', 'FRIENDLY'], key: 'social', label: 'Social' },
  { categories: ['NEWS'], key: 'ligue', label: 'Ligue' },
];

const CATEGORY_ICONS: Record<ManagerInboxCategory, { color: string; icon: typeof Heart }> = {
  CONTRACT: { color: '#FF9F6E', icon: FileText },
  DISCIPLINE: { color: '#E55B38', icon: ShieldAlert },
  FRIENDLY: { color: '#4BC06A', icon: Gamepad2 },
  NEWS: { color: '#5BC4B0', icon: Globe },
  PLAYER_MORALE: { color: '#FF6F4A', icon: Heart },
  PLAYER_RAISE: { color: '#F9C840', icon: TrendingUp },
  PLAYER_STARTING: { color: '#63A4FF', icon: PlayCircle },
  PRESS: { color: '#B87FFF', icon: Newspaper },
  SOCIAL: { color: '#4DE8E0', icon: MessageCircle },
  TEAM_MORALE: { color: '#F9D84A', icon: Users },
};

const PRIORITY_BORDER_COLORS: Record<string, string> = {
  HIGH: '#E55B38',
  LOW: '#4BC06A',
  MEDIUM: '#FF9F6E',
};

type ActionTone = 'positive' | 'neutral' | 'negative';

const ACTION_TONES: Record<ManagerInboxResponseAction, ActionTone> = {
  ACCEPT_RAISE: 'positive',
  ARCHIVE: 'neutral',
  DELAY_STARTING: 'neutral',
  DEMAND_TRAINING: 'negative',
  DISMISS_CONCERN: 'negative',
  ENCOURAGE_PLAYER: 'positive',
  FINE_PLAYER: 'negative',
  OPEN_NEGOTIATION: 'neutral',
  PROMISE_STARTING: 'positive',
  REASSURE_PLAYER: 'positive',
  REJECT_RAISE: 'negative',
  WARN_PLAYER: 'negative',
};

const ACTION_TONE_STYLES: Record<ActionTone, { bg: string; border: string; text: string }> = {
  negative: { bg: 'rgba(229,91,56,0.22)', border: 'rgba(229,91,56,0.55)', text: '#FFB0A0' },
  neutral: { bg: 'rgba(99,214,255,0.12)', border: 'rgba(99,214,255,0.38)', text: '#EAF3FF' },
  positive: { bg: 'rgba(75,192,106,0.22)', border: 'rgba(75,192,106,0.55)', text: '#A8FFBA' },
};

function textStyle(scale: GameScale, size: number, extra?: StyleProp<TextStyle>) {
  return [{ fontSize: scale.fs(size), lineHeight: scale.fs(size + 3) }, extra];
}

function getRelativeTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'date inconnue';
  const now = Date.now();
  const diffMs = now - date.getTime();
  if (diffMs < 0) return 'Maintenant';
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'Maintenant';
  if (diffMin < 60) return `Il y a ${diffMin}min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Il y a ${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return `Il y a ${diffD}j`;
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

function getUnreadCountForTab(items: ManagerInboxItem[], tab: TabKey): number {
  const def = TAB_DEFINITIONS.find((t) => t.key === tab);
  if (!def || !def.categories) return items.filter((i) => !i.readAt).length;
  return items.filter((i) => !i.readAt && def.categories!.includes(i.category)).length;
}

function filterItemsByTab(items: ManagerInboxItem[], tab: TabKey): ManagerInboxItem[] {
  const def = TAB_DEFINITIONS.find((t) => t.key === tab);
  if (!def || !def.categories) return items;
  return items.filter((i) => def.categories!.includes(i.category));
}

export function ManagerNotificationsButton({
  iconSize = 16,
  scale,
  size = 30,
  style,
  testID,
}: ManagerNotificationsButtonProps) {
  const queryClient = useQueryClient();
  const [isOpen, setOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<ManagerInboxItem | null>(null);
  const [respondingMessageId, setRespondingMessageId] = useState<string | null>(null);
  const [responseEffect, setResponseEffect] = useState<ManagerInboxResponseEffect | null>(null);
  const { data, isError, refetch } = useQuery({
    queryFn: getManagerInbox,
    queryKey: ['manager-inbox'],
    retry: false,
    staleTime: 30_000,
  });
  const inbox = data?.inbox ?? emptyManagerInbox;
  const label = `Notifications${inbox.unreadCount > 0 ? ` (${inbox.unreadCount})` : ''}`;

  const openNotifications = () => {
    void refetch()
      .then((result) => {
        setOpen(true);
        const freshInbox = result.data?.inbox ?? inbox;
        const unreadIds = freshInbox.items
          .filter((item) => !item.readAt)
          .map((item) => item.id);

        if (unreadIds.length === 0) {
          return undefined;
        }

        return markManagerInboxRead({ messageIds: unreadIds }).then((nextInbox) => {
          queryClient.setQueryData(['manager-inbox'], nextInbox);
        });
      })
      .catch(() => setOpen(true));
  };

  const closeAll = () => {
    setSelectedMessage(null);
    setOpen(false);
  };

  const handleRespond = (messageId: string, action: ManagerInboxResponseAction) => {
    setRespondingMessageId(messageId);
    void respondToManagerInboxMessage({ action, messageId })
      .then((nextInbox) => {
        queryClient.setQueryData(['manager-inbox'], nextInbox);
        setSelectedMessage(null);
        if (nextInbox.responseEffect) {
          setResponseEffect(nextInbox.responseEffect);
        }
      })
      .catch(() => undefined)
      .finally(() => setRespondingMessageId(null));
  };

  const handleNavigate = (item: ManagerInboxItem) => {
    void respondToManagerInboxMessage({ action: 'ARCHIVE', messageId: item.id })
      .then((nextInbox) => {
        queryClient.setQueryData(['manager-inbox'], nextInbox);
      })
      .catch(() => undefined);
    closeAll();
    const route = getNotificationRoute(item);
    if (isTransferNegotiationInboxItem(item)) {
      invalidateTransferNegotiationQueries(queryClient);
    }
    if (route) {
      router.push(route);
    }
  };

  return (
    <>
      <GameTopButton
        icon={Bell}
        iconSize={iconSize}
        label={label}
        onPress={openNotifications}
        scale={scale}
        size={size}
        style={style}
        testID={testID}
        withDot={inbox.urgentCount > 0}
      />
      <ManagerNotificationsModal
        hasError={isError && !data}
        inbox={inbox}
        onClose={() => setOpen(false)}
        onRefresh={() => { void refetch(); }}
        scale={scale}
        visible={isOpen}
        onOpenMessage={setSelectedMessage}
      />
      <ManagerInboxMessageModal
        item={selectedMessage}
        onClose={() => setSelectedMessage(null)}
        onNavigate={handleNavigate}
        onRespond={handleRespond}
        responding={Boolean(selectedMessage && respondingMessageId === selectedMessage.id)}
        scale={scale}
      />
      <ResponseEffectToast
        effect={responseEffect}
        onDismiss={() => setResponseEffect(null)}
        scale={scale}
      />
    </>
  );
}

function ManagerNotificationsModal({
  hasError,
  inbox,
  onClose,
  onOpenMessage,
  onRefresh,
  scale,
  visible,
}: {
  hasError: boolean;
  inbox: ManagerInbox;
  onClose: () => void;
  onOpenMessage: (item: ManagerInboxItem) => void;
  onRefresh: () => void;
  scale: GameScale;
  visible: boolean;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [refreshing, setRefreshing] = useState(false);
  const displayedItems = filterItemsByTab(inbox.items, activeTab);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    onRefresh();
    setTimeout(() => setRefreshing(false), 800);
  }, [onRefresh]);

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View testID="manager-notifications-modal" style={[styles.modalCard, { maxWidth: scale.s(460), padding: scale.s(10) }]}>
          <View style={styles.modalHeader}>
            <View style={[styles.titleGroup, { gap: scale.s(6) }]}>
              <Bell color="#8DFF1A" size={scale.s(15)} strokeWidth={2.5} />
              <View>
                <AppText style={textStyle(scale, 13, styles.modalTitle)}>Notifications manager</AppText>
                <AppText style={textStyle(scale, 8, styles.modalSubtitle)}>
                  {inbox.unreadCount} message(s) - {inbox.urgentCount} urgent(s)
                </AppText>
              </View>
            </View>
            <Pressable accessibilityLabel="Fermer notifications" accessibilityRole="button" onPress={onClose} style={styles.modalCloseButton}>
              <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.6} />
            </Pressable>
          </View>

          {/* Tab bar */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar} contentContainerStyle={[styles.tabBarContent, { gap: scale.s(5) }]}>
            {TAB_DEFINITIONS.map((tab) => {
              const isActive = activeTab === tab.key;
              const count = getUnreadCountForTab(inbox.items, tab.key);
              return (
                <Pressable
                  key={tab.key}
                  accessibilityLabel={tab.label}
                  accessibilityRole="tab"
                  onPress={() => setActiveTab(tab.key)}
                  style={[
                    styles.tab,
                    { paddingHorizontal: scale.s(9), paddingVertical: scale.s(4) },
                    isActive && styles.tabActive,
                  ]}>
                  <AppText style={textStyle(scale, 8, isActive ? styles.tabTextActive : styles.tabText)}>{tab.label}</AppText>
                  {count > 0 ? (
                    <View style={styles.tabBadge}>
                      <AppText style={textStyle(scale, 6, styles.tabBadgeText)}>{count}</AppText>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>

          {hasError ? (
            <AppText style={textStyle(scale, 9, styles.mutedText)}>Impossible de charger les notifications manager.</AppText>
          ) : displayedItems.length > 0 ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.notificationList}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#63D6FF" colors={['#63D6FF']} />}
            >
              {displayedItems.map((item, index) => (
                <View key={item.id}>
                  <NotificationRow item={item} onOpen={onOpenMessage} scale={scale} />
                  {index < displayedItems.length - 1 ? <View style={styles.rowSeparator} /> : null}
                </View>
              ))}
            </ScrollView>
          ) : activeTab === 'all' ? (
            <View style={styles.emptyState}>
              <Bell color="#AFC7D8" size={scale.s(28)} strokeWidth={1.5} />
              <AppText style={textStyle(scale, 10, styles.emptyStateTitle)}>Boite vide</AppText>
              <AppText style={textStyle(scale, 8, styles.mutedText)}>Votre vestiaire est calme.</AppText>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <AppText style={textStyle(scale, 9, styles.mutedText)}>Aucun message dans cette categorie.</AppText>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

function NotificationRow({
  item,
  onOpen,
  scale,
}: {
  item: ManagerInboxItem;
  onOpen: (item: ManagerInboxItem) => void;
  scale: GameScale;
}) {
  const catConfig = CATEGORY_ICONS[item.category];
  const IconComponent = catConfig?.icon ?? Bell;
  const iconColor = catConfig?.color ?? '#AFC7D8';
  const borderColor = PRIORITY_BORDER_COLORS[item.priority] ?? '#4BC06A';
  const isUnread = !item.readAt;

  return (
    <Pressable
      accessibilityLabel={`Ouvrir mail ${item.title}`}
      accessibilityRole="button"
      onPress={() => onOpen(item)}
      style={({ pressed }) => [
        styles.notificationRow,
        { gap: scale.s(6), marginBottom: scale.s(3), padding: scale.s(7), borderLeftColor: borderColor, borderLeftWidth: 3 },
        pressed && styles.pressedSoft,
      ]}>
      <View style={styles.notificationRowBody}>
        {/* Category icon */}
        <View style={[styles.categoryIconCircle, { backgroundColor: `${iconColor}22`, height: scale.s(28), width: scale.s(28) }]}>
          <IconComponent color={iconColor} size={scale.s(14)} strokeWidth={2.2} />
        </View>

        <View style={styles.notificationRowContent}>
          <View style={styles.notificationRowHeader}>
            <View style={styles.notificationTitleRow}>
              {isUnread ? <View style={styles.unreadDot} /> : null}
              <AppText numberOfLines={1} style={textStyle(scale, 9, styles.notificationTitle)}>
                {item.title}
              </AppText>
            </View>
            <AppText style={textStyle(scale, 6, styles.notificationTime)}>
              {getRelativeTime(item.createdAt)}
            </AppText>
          </View>
          <AppText numberOfLines={2} style={textStyle(scale, 8, styles.notificationSummary)}>
            {item.summary}
          </AppText>
          <View style={styles.notificationMetaRow}>
            <AppText numberOfLines={1} style={textStyle(scale, 7, styles.notificationMeta)}>
              {formatNotificationCategory(item.category)}
            </AppText>
            <View style={[styles.notificationBadge, { backgroundColor: getNotificationPriorityColor(item.priority) }]}>
              <AppText style={textStyle(scale, 5, styles.notificationBadgeText)}>{formatNotificationPriority(item.priority)}</AppText>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function ManagerInboxMessageModal({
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
  const choices = item ? getNotificationResponseChoices(item) : [];
  const catConfig = item ? CATEGORY_ICONS[item.category] : null;
  const IconComponent = catConfig?.icon ?? Bell;
  const iconColor = catConfig?.color ?? '#AFC7D8';

  return (
    <Modal animationType="fade" transparent visible={Boolean(item)} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        {item ? (
          <View testID="manager-inbox-message-modal" style={[styles.modalCard, { maxWidth: scale.s(500), padding: scale.s(10) }]}>
            <View style={styles.modalHeader}>
              <View style={styles.messageTitleBlock}>
                <AppText numberOfLines={1} style={textStyle(scale, 13, styles.modalTitle)}>{item.title}</AppText>
                {/* Category and priority badges */}
                <View style={[styles.detailBadgeRow, { gap: scale.s(5), marginTop: scale.s(3) }]}>
                  <View style={[styles.categoryPill, { backgroundColor: `${iconColor}22`, borderColor: `${iconColor}55` }]}>
                    <IconComponent color={iconColor} size={scale.s(9)} strokeWidth={2.5} />
                    <AppText style={textStyle(scale, 7, { color: iconColor, fontWeight: '800' })}>{formatNotificationCategory(item.category)}</AppText>
                  </View>
                  <View style={[styles.priorityPill, { backgroundColor: getNotificationPriorityColor(item.priority) }]}>
                    <AppText style={textStyle(scale, 6, styles.notificationBadgeText)}>{formatNotificationPriority(item.priority)}</AppText>
                  </View>
                </View>
                {/* Source line */}
                <View style={[styles.sourceRow, { gap: scale.s(4), marginTop: scale.s(3) }]}>
                  <IconComponent color={iconColor} size={scale.s(10)} strokeWidth={2} />
                  <AppText numberOfLines={1} style={textStyle(scale, 7, styles.notificationMeta)}>
                    {item.source} - {getRelativeTime(item.createdAt)}
                  </AppText>
                </View>
              </View>
              <Pressable accessibilityLabel="Fermer mail" accessibilityRole="button" onPress={onClose} style={styles.modalCloseButton}>
                <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.6} />
              </Pressable>
            </View>

            <View style={[styles.messageSummaryBox, { padding: scale.s(8) }]}>
              <AppText style={textStyle(scale, 9, styles.messageSummaryText)}>{item.summary}</AppText>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={styles.messageBodyScroll}>
              <AppText style={textStyle(scale, 10, styles.messageBodyText)}>{item.body}</AppText>
            </ScrollView>

            <View style={[styles.messageActionRow, { gap: scale.s(6) }]}>
              {choices.map((choice, index) => {
                const tone = choice.navigate ? 'positive' as ActionTone : (ACTION_TONES[choice.action] ?? 'neutral');
                const toneStyle = ACTION_TONE_STYLES[tone];
                return (
                  <Pressable
                    accessibilityLabel={choice.label}
                    accessibilityRole="button"
                    disabled={responding}
                    key={`${choice.action}-${choice.label}-${index}`}
                    onPress={() => {
                      if (!item) return;
                      if (choice.navigate && onNavigate) {
                        onNavigate(item);
                      } else {
                        onRespond(item.id, choice.action);
                      }
                    }}
                    style={({ pressed }) => [
                      styles.actionButton,
                      {
                        backgroundColor: toneStyle.bg,
                        borderColor: toneStyle.border,
                        minHeight: scale.s(31),
                      },
                      responding && styles.disabledAction,
                      pressed && styles.pressedSoft,
                    ]}>
                    {tone === 'positive' ? (
                      <Send color={toneStyle.text} size={scale.s(12)} strokeWidth={2.8} />
                    ) : tone === 'negative' ? (
                      <ShieldAlert color={toneStyle.text} size={scale.s(12)} strokeWidth={2.5} />
                    ) : (
                      <CheckCircle2 color={toneStyle.text} size={scale.s(12)} strokeWidth={2.7} />
                    )}
                    <AppText style={textStyle(scale, 8, { color: toneStyle.text, fontWeight: '900', textTransform: 'uppercase' })}>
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

function ResponseEffectToast({
  effect,
  onDismiss,
  scale,
}: {
  effect: ManagerInboxResponseEffect | null;
  onDismiss: () => void;
  scale: GameScale;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (effect) {
      Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      timerRef.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
          onDismiss();
        });
      }, 3000);
    } else {
      opacity.setValue(0);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [effect, onDismiss, opacity]);

  if (!effect) return null;

  const isPositive = effect.moraleDelta >= 0;
  const deltaColor = isPositive ? '#4BC06A' : '#E55B38';
  const deltaArrow = isPositive ? '↑' : '↓';
  const deltaSign = isPositive ? '+' : '';

  return (
    <Modal animationType="none" transparent visible>
      <Pressable style={styles.toastBackdrop} onPress={onDismiss}>
        <Animated.View style={[styles.toastCard, { opacity, maxWidth: scale.s(360), padding: scale.s(12) }]}>
          {/* Player name + morale delta */}
          <View style={[styles.toastHeader, { gap: scale.s(8) }]}>
            {effect.playerName ? (
              <AppText style={textStyle(scale, 11, styles.toastPlayerName)}>{effect.playerName}</AppText>
            ) : null}
            <View style={[styles.toastDeltaBadge, { backgroundColor: `${deltaColor}22`, borderColor: `${deltaColor}55` }]}>
              <AppText style={textStyle(scale, 10, { color: deltaColor, fontWeight: '900' })}>
                {deltaSign}{effect.moraleDelta} {deltaArrow}
              </AppText>
            </View>
          </View>

          {/* Personality reaction */}
          {effect.personalityReaction ? (
            <View style={[styles.speechBubble, { padding: scale.s(8), marginTop: scale.s(6) }]}>
              <AppText style={textStyle(scale, 9, styles.speechBubbleText)}>"{effect.personalityReaction}"</AppText>
            </View>
          ) : null}

          {/* Team effect */}
          {effect.teamEffect ? (
            <AppText style={textStyle(scale, 8, [styles.toastTeamEffect, { marginTop: scale.s(5) }])}>
              {effect.teamEffect}
            </AppText>
          ) : null}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

function formatNotificationCategory(category: ManagerInboxCategory) {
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
    TEAM_MORALE: 'Moral equipe',
  };

  return labels[category];
}

function formatNotificationPriority(priority: ManagerInboxItem['priority']) {
  if (priority === 'HIGH') return 'Urgent';
  if (priority === 'MEDIUM') return 'A traiter';
  return 'Info';
}

function getNotificationPriorityColor(priority: ManagerInboxItem['priority']) {
  if (priority === 'HIGH') return '#E55B38';
  if (priority === 'MEDIUM') return '#2274A5';
  return '#4B8F29';
}

type InboxResponseChoice = {
  action: ManagerInboxResponseAction;
  label: string;
  navigate?: boolean;
};

function getNotificationResponseChoices(item: ManagerInboxItem): InboxResponseChoice[] {
  const category = item.category;
  const metadata = item.metadata as Record<string, unknown> | null | undefined;
  const subType = metadata?.subType as string | undefined;

  if (metadata?.source === 'FACILITY_BOOST') {
    return [{ action: 'ARCHIVE', label: item.actionLabel ?? 'Voir', navigate: true }];
  }
  if (isTransferNegotiationInboxItem(item)) {
    return [
      { action: 'ARCHIVE', label: item.actionLabel ?? 'Ouvrir négociation', navigate: true },
      { action: 'ARCHIVE', label: 'Plus tard' },
    ];
  }

  switch (category) {
    case 'PLAYER_MORALE': {
      if (subType === 'promise_kept') {
        return [
          { action: 'ENCOURAGE_PLAYER', label: 'Feliciter' },
          { action: 'ARCHIVE', label: 'Classer' },
        ];
      }
      if (subType === 'promise_broken') {
        return [
          { action: 'REASSURE_PLAYER', label: "S'excuser" },
          { action: 'DISMISS_CONCERN', label: 'Assumer' },
          { action: 'FINE_PLAYER', label: 'Sanctionner' },
        ];
      }
      return [
        { action: 'ENCOURAGE_PLAYER', label: 'Encourager' },
        { action: 'REASSURE_PLAYER', label: 'Rassurer' },
        { action: 'WARN_PLAYER', label: 'Avertir' },
        { action: 'ARCHIVE', label: 'Ignorer' },
      ];
    }
    case 'PLAYER_STARTING':
      return [
        { action: 'PROMISE_STARTING', label: 'Promis!' },
        { action: 'DELAY_STARTING', label: 'Plus tard' },
        { action: 'DEMAND_TRAINING', label: 'Travaille plus!' },
        { action: 'ENCOURAGE_PLAYER', label: 'Encourager' },
      ];
    case 'PLAYER_RAISE':
      return [
        { action: 'ACCEPT_RAISE', label: 'Accepter' },
        { action: 'OPEN_NEGOTIATION', label: 'Ouvrir nego' },
        { action: 'REJECT_RAISE', label: 'Refuser' },
      ];
    case 'CONTRACT':
      return [
        { action: 'OPEN_NEGOTIATION', label: 'Renouveler' },
        { action: 'ARCHIVE', label: 'Plus tard' },
      ];
    case 'PRESS':
      return [{ action: 'ARCHIVE', label: 'Aller a la conference', navigate: true }];
    case 'FRIENDLY':
    case 'SOCIAL':
      return [{ action: 'ARCHIVE', label: 'Voir' }];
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

function getNotificationRoute(item: ManagerInboxItem): Href | null {
  const metadata = item.metadata as Record<string, unknown> | null | undefined;
  const route = metadata?.route;

  if (typeof route === 'string' && route.startsWith('/')) {
    return route as Href;
  }

  if (item.category === 'PRESS') {
    return '/(tabs)/match';
  }
  if (isTransferNegotiationInboxItem(item)) {
    return '/club/manager-office/transfers';
  }

  return null;
}

function isTransferNegotiationInboxItem(item: ManagerInboxItem) {
  const metadata = item.metadata as Record<string, unknown> | null | undefined;
  return item.source === 'Marché des transferts' ||
    item.fingerprint.startsWith('transfer-negotiation:') ||
    metadata?.source === 'TRANSFER_NEGOTIATION';
}

function invalidateTransferNegotiationQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ['transfer-negotiations'] });
  void queryClient.invalidateQueries({ queryKey: ['transfer-market'] });
}

const styles = StyleSheet.create({
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,5,15,0.64)',
    flex: 1,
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
  modalSubtitle: {
    color: '#AFC7D8',
    fontWeight: '800',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  // Tab bar
  tabBar: {
    flexGrow: 0,
    maxHeight: 34,
  },
  tabBarContent: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 2,
  },
  tab: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.6)',
    borderColor: 'rgba(120,210,255,0.18)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
  },
  tabActive: {
    backgroundColor: 'rgba(99,214,255,0.18)',
    borderColor: 'rgba(99,214,255,0.55)',
  },
  tabText: {
    color: '#AFC7D8',
    fontWeight: '800',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  tabBadge: {
    alignItems: 'center',
    backgroundColor: '#E55B38',
    borderRadius: 999,
    justifyContent: 'center',
    minWidth: 16,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  // Notification list
  notificationList: {
    flex: 1,
  },
  rowSeparator: {
    backgroundColor: 'rgba(145,185,225,0.1)',
    height: 1,
    marginHorizontal: 4,
    marginVertical: 2,
  },
  // Notification row
  notificationRow: {
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderColor: 'rgba(120,210,255,0.22)',
    borderRadius: 7,
    borderWidth: 1,
  },
  notificationRowBody: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  categoryIconCircle: {
    alignItems: 'center',
    borderRadius: 999,
    justifyContent: 'center',
  },
  notificationRowContent: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  notificationRowHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'space-between',
  },
  notificationTitleRow: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    minWidth: 0,
  },
  unreadDot: {
    backgroundColor: '#63A4FF',
    borderRadius: 999,
    height: 7,
    width: 7,
  },
  notificationTitle: {
    color: '#FFFFFF',
    flex: 1,
    fontWeight: '900',
  },
  notificationTime: {
    color: '#8A9BB0',
    fontWeight: '700',
  },
  notificationSummary: {
    color: '#C9D7E5',
    fontWeight: '700',
  },
  notificationMetaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginTop: 1,
  },
  notificationMeta: {
    color: '#8DFF1A',
    fontWeight: '800',
  },
  notificationBadge: {
    alignItems: 'center',
    borderRadius: 999,
    justifyContent: 'center',
    minWidth: 36,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  notificationBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  // Message detail modal
  messageTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  detailBadgeRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryPill: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  priorityPill: {
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  sourceRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  messageSummaryBox: {
    backgroundColor: 'rgba(99,214,255,0.12)',
    borderColor: 'rgba(99,214,255,0.32)',
    borderRadius: 8,
    borderWidth: 1,
  },
  messageSummaryText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  messageBodyScroll: {
    maxHeight: 120,
  },
  messageBodyText: {
    color: '#EAF3FF',
    fontWeight: '700',
  },
  messageActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 7,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
    minWidth: 110,
    paddingHorizontal: 6,
  },
  disabledAction: {
    opacity: 0.55,
  },
  // Empty state
  emptyState: {
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
    paddingVertical: 28,
  },
  emptyStateTitle: {
    color: '#C9D7E5',
    fontWeight: '900',
  },
  mutedText: {
    color: '#AFC7D8',
    fontWeight: '700',
    textAlign: 'center',
  },
  // Response effect toast
  toastBackdrop: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 60,
    paddingHorizontal: 20,
  },
  toastCard: {
    backgroundColor: 'rgba(3,19,34,0.97)',
    borderColor: 'rgba(99,214,255,0.45)',
    borderRadius: 10,
    borderWidth: 1,
    width: '100%',
  },
  toastHeader: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  toastPlayerName: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  toastDeltaBadge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  speechBubble: {
    backgroundColor: 'rgba(99,214,255,0.08)',
    borderColor: 'rgba(99,214,255,0.25)',
    borderRadius: 8,
    borderWidth: 1,
  },
  speechBubbleText: {
    color: '#C9D7E5',
    fontStyle: 'italic',
    fontWeight: '700',
  },
  toastTeamEffect: {
    color: '#F9C840',
    fontWeight: '800',
  },
  pressedSoft: {
    opacity: 0.72,
  },
  titleGroup: {
    alignItems: 'center',
    flexDirection: 'row',
  },
});
