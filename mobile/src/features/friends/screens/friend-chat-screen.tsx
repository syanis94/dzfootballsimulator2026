import DateTimePicker from '@react-native-community/datetimepicker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Calendar, Clock, Send, Swords, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  buildFriendlyChallengeMessage,
  parseFriendlyChallengeScheduledAt,
} from '@/features/friends/friendly-challenge-message';
import {
  getFriendMessages,
  markFriendMessagesRead,
  respondToFriendChallenge,
  sendFriendChallenge,
  type FriendChallengeVenue,
  sendFriendMessage,
  type FriendMessage,
} from '@/features/friends/api/friends-api';
import { AppText } from '@/shared/components/app-text';
import { formatHourLabel } from '@/shared/formatters/time-format';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');
const MAX_MESSAGE_LENGTH = 500;

type VenueKey = FriendChallengeVenue;

const VENUES: { description: string; key: VenueKey; label: string }[] = [
  { description: 'Ton stade', key: 'HOME', label: '🏟️ Domicile' },
  { description: 'Stade de l\'adversaire', key: 'AWAY', label: '✈️ Extérieur' },
  { description: '100 000 places · Alger', key: 'NEUTRAL', label: '⭐ Stade 5 Juillet' },
];

function textStyle(scale: GameScale, size: number, extra?: StyleProp<TextStyle>) {
  return [{ fontSize: scale.fs(size), lineHeight: scale.fs(size + 3) }, extra];
}

function formatDate(d: Date) {
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function formatTime(d: Date) {
  return formatHourLabel(d);
}
function formatMsgTime(createdAt: string) {
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return '';
  return formatHourLabel(d);
}

export function sortFriendMessagesForDisplay(messages: FriendMessage[]) {
  return messages.slice().sort((left, right) => {
    const leftTime = new Date(left.createdAt).getTime();
    const rightTime = new Date(right.createdAt).getTime();
    const timeDiff = leftTime - rightTime;
    if (timeDiff !== 0) return timeDiff;
    return left.id.localeCompare(right.id);
  });
}

export function buildChallengeScheduledAt(date: Date, time: Date) {
  const scheduledAt = new Date(date);
  scheduledAt.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return scheduledAt;
}

export { buildFriendlyChallengeMessage } from '@/features/friends/friendly-challenge-message';

export function ensureFutureChallengeScheduledAt(date: Date, time: Date, now = new Date()) {
  const scheduledAt = buildChallengeScheduledAt(date, time);
  if (scheduledAt.getTime() > now.getTime()) {
    return scheduledAt;
  }

  const nextAvailableDate = new Date(scheduledAt);
  while (nextAvailableDate.getTime() <= now.getTime()) {
    nextAvailableDate.setDate(nextAvailableDate.getDate() + 1);
  }

  return nextAvailableDate;
}

function getMutationErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : null;
}

export function FriendChatScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{
    friendClubId: string;
    friendClubName: string;
    friendId: string;
    friendName: string;
  }>();
  const friendId = params.friendId ?? '';
  const friendName = params.friendName ?? 'Ami';
  const friendClubId = params.friendClubId ?? '';

  const [messageText, setMessageText] = useState('');
  const [showChallengeModal, setShowChallengeModal] = useState(false);

  // Challenge state
  const [challengeDate, setChallengeDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d;
  });
  const [challengeTime, setChallengeTime] = useState(() => {
    const d = new Date();
    d.setHours(18, 0, 0, 0);
    return d;
  });
  const [venue, setVenue] = useState<VenueKey>('HOME');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const flatListRef = useRef<FlatList<FriendMessage>>(null);

  const messagesQuery = useQuery({
    enabled: Boolean(friendId),
    queryFn: () => getFriendMessages(friendId),
    queryKey: ['friend-messages', friendId],
    refetchInterval: 6_000,
  });

  const messages = sortFriendMessagesForDisplay(messagesQuery.data?.messages ?? []);

  const sendMutation = useMutation({
    mutationFn: (content: string) => sendFriendMessage(friendId, content),
    onSuccess: (data) => {
      setMessageText('');
      queryClient.setQueryData<{ messages: FriendMessage[]; nextCursor?: string | null }>(
        ['friend-messages', friendId],
        (old) => ({
          messages: sortFriendMessagesForDisplay([...(old?.messages ?? []), data.message]),
          nextCursor: old?.nextCursor,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ['friend-counts'] });
    },
  });

  const respondChallengeMutation = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) =>
      respondToFriendChallenge(id, accept),
    onSuccess: (_, vars) => {
      // Send a confirmation message
      const body = vars.accept
        ? '✅ Demande acceptée! Le match amical a été ajouté au calendrier.'
        : '❌ Demande refusée.';
      void sendFriendMessage(friendId, body).then((data) => {
        queryClient.setQueryData<{ messages: FriendMessage[]; nextCursor?: string | null }>(
          ['friend-messages', friendId],
          (old) => ({
            messages: sortFriendMessagesForDisplay([...(old?.messages ?? []), data.message]),
            nextCursor: old?.nextCursor,
          }),
        );
      });
      void queryClient.invalidateQueries({ queryKey: ['my-season'] });
    },
  });

  const challengeMutation = useMutation({
    mutationFn: () => sendFriendChallenge({
      friendClubId,
      scheduledAt: ensureFutureChallengeScheduledAt(challengeDate, challengeTime).toISOString(),
      venue,
    }),
    onSuccess: (data) => {
      const venueLabel = VENUES.find((v) => v.key === venue)?.label ?? venue;
      const challengeId = data?.challenge?.id ?? '';
      const scheduledAt = parseFriendlyChallengeScheduledAt(
        data?.challenge?.scheduledAt,
        ensureFutureChallengeScheduledAt(challengeDate, challengeTime),
      );
      const body = buildFriendlyChallengeMessage({ challengeId, scheduledAt, venueLabel });
      void sendFriendMessage(friendId, body).then((msgData) => {
        queryClient.setQueryData<{ messages: FriendMessage[]; nextCursor?: string | null }>(
          ['friend-messages', friendId],
          (old) => ({
            messages: sortFriendMessagesForDisplay([...(old?.messages ?? []), msgData.message]),
            nextCursor: old?.nextCursor,
          }),
        );
      });
      setShowChallengeModal(false);
    },
  });
  const challengeErrorMessage = getMutationErrorMessage(challengeMutation.error);

  useEffect(() => {
    if (!friendId) return;
    void markFriendMessagesRead(friendId).catch(() => undefined);
    void queryClient.invalidateQueries({ queryKey: ['friend-counts'] });
    void queryClient.invalidateQueries({ queryKey: ['friend-unread-per-friend'] });
  }, [friendId, queryClient, messages.length]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [messages.length]);

  const handleSend = useCallback(() => {
    const t = messageText.trim();
    if (t.length > 0 && t.length <= MAX_MESSAGE_LENGTH) sendMutation.mutate(t);
  }, [messageText, sendMutation]);

  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.bg}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}>
          <View style={[styles.content, { paddingHorizontal: scale.sx(16), paddingTop: scale.sy(6) }]}>

            {/* ── Header ── */}
            <View style={[styles.header, { gap: scale.s(8), minHeight: scale.s(38) }]}>
              <Pressable
                accessibilityLabel="Retour"
                accessibilityRole="button"
                onPress={() => router.back()}
                style={({ pressed }) => [styles.iconBtn, { height: scale.s(32), width: scale.s(32) }, pressed && styles.pressed]}>
                <ArrowLeft color="#EAF3FF" size={scale.s(16)} strokeWidth={2.8} />
              </Pressable>
              <View style={styles.headerText}>
                <AppText numberOfLines={1} style={textStyle(scale, 14, styles.headerTitle)}>{friendName}</AppText>
              </View>
              {friendClubId ? (
                <Pressable
                  accessibilityLabel="Demande match amical"
                  accessibilityRole="button"
                  onPress={() => {
                    challengeMutation.reset();
                    setShowChallengeModal(true);
                  }}
                  style={({ pressed }) => [styles.defyBtn, { height: scale.s(32), paddingHorizontal: scale.s(10) }, pressed && styles.pressed]}>
                  <Swords color="#8DFF1A" size={scale.s(13)} strokeWidth={2.5} />
                  <AppText style={textStyle(scale, 8, styles.defyBtnText)}>Demande</AppText>
                </Pressable>
              ) : null}
            </View>

            {/* ── Messages ── */}
            {messagesQuery.isLoading ? (
              <View style={styles.center}>
                <ActivityIndicator color="#8DFF1A" />
              </View>
            ) : messages.length === 0 ? (
              <View style={styles.center}>
                <Swords color="#AFC7D8" size={scale.s(26)} strokeWidth={1.5} />
                <AppText style={textStyle(scale, 10, styles.emptyTitle)}>Aucun message</AppText>
                <AppText style={textStyle(scale, 8, styles.muted)}>Commencez la conversation !</AppText>
              </View>
            ) : (
              <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={(item) => item.id}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
                renderItem={({ item }) => (
                <Bubble
                  friendId={friendId}
                  message={item}
                  onAcceptChallenge={(id) => respondChallengeMutation.mutate({ accept: true, id })}
                  onRefuseChallenge={(id) => respondChallengeMutation.mutate({ accept: false, id })}
                  respondingChallengeId={respondChallengeMutation.isPending ? '' : null}
                  scale={scale}
                />
              )}
                showsVerticalScrollIndicator={false}
                style={styles.list}
                contentContainerStyle={{ gap: scale.s(3), paddingVertical: scale.s(8) }}
              />
            )}

            {/* ── Input ── */}
            <View style={[styles.inputBar, { gap: scale.s(6), padding: scale.s(6) }]}>
              <TextInput
                maxLength={MAX_MESSAGE_LENGTH}
                multiline
                onChangeText={setMessageText}
                placeholder="Message..."
                placeholderTextColor="#5A7A8C"
                style={[styles.input, { fontSize: scale.fs(10), maxHeight: scale.s(70) }]}
                value={messageText}
              />
              <Pressable
                accessibilityLabel="Envoyer"
                accessibilityRole="button"
                disabled={sendMutation.isPending || messageText.trim().length === 0}
                onPress={handleSend}
                style={({ pressed }) => [
                  styles.sendBtn,
                  { height: scale.s(32), width: scale.s(32) },
                  pressed && styles.pressed,
                  (sendMutation.isPending || messageText.trim().length === 0) && styles.disabled,
                ]}>
                {sendMutation.isPending
                  ? <ActivityIndicator color="#000A14" size="small" />
                  : <Send color="#000A14" size={scale.s(14)} strokeWidth={2.8} />}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* ══════════ CHALLENGE MODAL ══════════ */}
      <Modal animationType="slide" transparent visible={showChallengeModal} onRequestClose={() => {
        challengeMutation.reset();
        setShowChallengeModal(false);
      }}>
        <Pressable style={styles.modalOverlay} onPress={() => {
          challengeMutation.reset();
          setShowChallengeModal(false);
        }}>
          <Pressable style={[styles.modalSheet, { maxWidth: scale.s(480), padding: scale.s(16) }]} onPress={() => {}}>

            {/* Modal header */}
            <View style={styles.modalHeaderRow}>
              <View style={[styles.modalTitleGroup, { gap: scale.s(8) }]}>
                <Swords color="#8DFF1A" size={scale.s(20)} strokeWidth={2.3} />
                <View>
                  <AppText style={textStyle(scale, 14, styles.modalTitle)}>Demande match amical</AppText>
                  <AppText style={textStyle(scale, 8, styles.muted)}>Demander un match à {friendName}</AppText>
                </View>
              </View>
              <Pressable onPress={() => {
                challengeMutation.reset();
                setShowChallengeModal(false);
              }} style={styles.closeBtn}>
                <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.6} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scale.s(14) }}>

              {/* ── Date picker ── */}
              <AppText style={textStyle(scale, 8, styles.fieldLabel)}>DATE DU MATCH</AppText>
              <Pressable
                onPress={() => { setShowDatePicker(true); setShowTimePicker(false); }}
                style={[styles.pickerRow, { marginTop: scale.s(6), marginBottom: scale.s(14), padding: scale.s(10) }]}>
                <Calendar color="#63D6FF" size={scale.s(16)} strokeWidth={2} />
                <AppText style={textStyle(scale, 12, styles.pickerValue)}>{formatDate(challengeDate)}</AppText>
                <AppText style={textStyle(scale, 8, styles.pickerTap)}>Changer</AppText>
              </Pressable>

              {/* ── Time picker ── */}
              <AppText style={textStyle(scale, 8, styles.fieldLabel)}>HEURE DU MATCH</AppText>
              <Pressable
                onPress={() => { setShowTimePicker(true); setShowDatePicker(false); }}
                style={[styles.pickerRow, { marginTop: scale.s(6), marginBottom: scale.s(14), padding: scale.s(10) }]}>
                <Clock color="#63D6FF" size={scale.s(16)} strokeWidth={2} />
                <AppText style={textStyle(scale, 12, styles.pickerValue)}>{formatTime(challengeTime)}</AppText>
                <AppText style={textStyle(scale, 8, styles.pickerTap)}>Changer</AppText>
              </Pressable>

              {/* Native date/time picker */}
              {showDatePicker ? (
                <DateTimePicker
                  display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
                  locale="fr-FR"
                  minimumDate={new Date()}
                  mode="date"
                  onChange={(_, selected) => {
                    if (Platform.OS === 'android') setShowDatePicker(false);
                    if (selected) setChallengeDate(selected);
                  }}
                  textColor="#EAF3FF"
                  themeVariant="dark"
                  value={challengeDate}
                />
              ) : null}
              {showTimePicker ? (
                <DateTimePicker
                  display={Platform.OS === 'ios' ? 'spinner' : 'clock'}
                  is24Hour
                  locale="fr-FR"
                  mode="time"
                  onChange={(_, selected) => {
                    if (Platform.OS === 'android') setShowTimePicker(false);
                    if (selected) setChallengeTime(selected);
                  }}
                  textColor="#EAF3FF"
                  themeVariant="dark"
                  value={challengeTime}
                />
              ) : null}

              {/* ── Venue ── */}
              <AppText style={[textStyle(scale, 8, styles.fieldLabel), { marginBottom: scale.s(6) }]}>STADE</AppText>
              {VENUES.map((v) => (
                <Pressable
                  key={v.key}
                  onPress={() => setVenue(v.key)}
                  style={[
                    styles.venueRow,
                    { marginBottom: scale.s(6), padding: scale.s(10) },
                    venue === v.key && styles.venueRowActive,
                  ]}>
                  <View style={[styles.radio, venue === v.key && styles.radioActive]} />
                  <View style={{ flex: 1 }}>
                    <AppText style={textStyle(scale, 10, venue === v.key ? styles.venueActive : styles.venueText)}>
                      {v.label}
                    </AppText>
                    <AppText style={textStyle(scale, 7, styles.muted)}>{v.description}</AppText>
                  </View>
                </Pressable>
              ))}

              {challengeErrorMessage ? (
                <AppText style={[textStyle(scale, 8, styles.modalError), { marginTop: scale.s(8) }]}>
                  {challengeErrorMessage}
                </AppText>
              ) : null}

              {/* ── Confirm ── */}
              <Pressable
                accessibilityLabel="Envoyer la demande match amical"
                accessibilityRole="button"
                disabled={challengeMutation.isPending}
                onPress={() => challengeMutation.mutate()}
                style={({ pressed }) => [
                  styles.confirmBtn,
                  { marginTop: scale.s(14), marginBottom: scale.s(4), minHeight: scale.s(42) },
                  pressed && styles.pressed,
                  challengeMutation.isPending && styles.disabled,
                ]}>
                {challengeMutation.isPending
                  ? <ActivityIndicator color="#000A14" size="small" />
                  : <Swords color="#000A14" size={scale.s(16)} strokeWidth={2.8} />}
                <AppText style={textStyle(scale, 11, styles.confirmText)}>
                  {challengeMutation.isPending ? 'Envoi...' : 'Envoyer la demande'}
                </AppText>
              </Pressable>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </ImageBackground>
  );
}

const CHALLENGE_REGEX = /\[challenge:([^\]]+)\]/;

function parseChallengeId(content: string): string | null {
  const match = CHALLENGE_REGEX.exec(content);
  return match ? (match[1] ?? null) : null;
}

function cleanContent(content: string): string {
  return content.replace(CHALLENGE_REGEX, '').trim();
}

function Bubble({
  friendId,
  message,
  onAcceptChallenge,
  onRefuseChallenge,
  respondingChallengeId,
  scale,
}: {
  friendId: string;
  message: FriendMessage;
  onAcceptChallenge: (id: string) => void;
  onRefuseChallenge: (id: string) => void;
  respondingChallengeId: string | null;
  scale: GameScale;
}) {
  const mine = message.senderId !== friendId;
  const challengeId = parseChallengeId(message.content);
  const isChallenge = Boolean(challengeId);
  const displayContent = cleanContent(message.content);
  // Show Accept/Refuse only if it's a challenge from the friend (not mine)
  const showActions = isChallenge && !mine && challengeId;

  return (
    <View style={[styles.bubbleWrap, mine && styles.bubbleWrapMine]}>
      <View style={[
        styles.bubble,
        mine ? styles.bubbleMine : styles.bubbleFriend,
        isChallenge && styles.bubbleChallenge,
        { maxWidth: showActions ? '88%' : '78%', padding: scale.s(8) },
      ]}>
        <AppText style={textStyle(scale, 10, mine ? styles.bubbleTextMine : styles.bubbleTextFriend)}>
          {displayContent}
        </AppText>
        {showActions ? (
          <View style={[styles.challengeActions, { gap: scale.s(6), marginTop: scale.s(8) }]}>
            <Pressable
              disabled={respondingChallengeId !== null}
              onPress={() => onAcceptChallenge(challengeId!)}
              style={({ pressed }) => [styles.acceptBtn, { flex: 1, minHeight: scale.s(30) }, pressed && styles.pressed]}>
              <AppText style={textStyle(scale, 9, styles.acceptBtnText)}>✅ Accepter</AppText>
            </Pressable>
            <Pressable
              disabled={respondingChallengeId !== null}
              onPress={() => onRefuseChallenge(challengeId!)}
              style={({ pressed }) => [styles.refuseBtn, { flex: 1, minHeight: scale.s(30) }, pressed && styles.pressed]}>
              <AppText style={textStyle(scale, 9, styles.refuseBtnText)}>❌ Refuser</AppText>
            </Pressable>
          </View>
        ) : null}
        <AppText style={textStyle(scale, 6, styles.bubbleTime)}>{formatMsgTime(message.createdAt)}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,8,18,0.45)' },
  bg: { flex: 1 },
  bubble: { borderRadius: 10, gap: 2 },
  bubbleFriend: {
    backgroundColor: 'rgba(4,20,34,0.92)',
    borderBottomLeftRadius: 2,
    borderColor: 'rgba(120,210,255,0.22)',
    borderWidth: 1,
  },
  bubbleMine: {
    backgroundColor: 'rgba(99,214,255,0.18)',
    borderBottomRightRadius: 2,
    borderColor: 'rgba(99,214,255,0.42)',
    borderWidth: 1,
  },
  bubbleTextFriend: { color: '#EAF3FF', fontWeight: '700' },
  bubbleTextMine: { color: '#EAF3FF', fontWeight: '700' },
  bubbleTime: { color: '#8A9BB0', fontWeight: '700', marginTop: 2, textAlign: 'right' },
  bubbleChallenge: {
    borderColor: 'rgba(141,255,26,0.4)',
    borderWidth: 1.5,
  },
  bubbleWrap: { alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'flex-start' },
  bubbleWrapMine: { justifyContent: 'flex-end' },
  challengeActions: { flexDirection: 'row' },
  acceptBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(75,192,106,0.22)',
    borderColor: 'rgba(75,192,106,0.6)',
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
  },
  acceptBtnText: { color: '#A8FFBA', fontWeight: '900' },
  refuseBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(229,91,56,0.18)',
    borderColor: 'rgba(229,91,56,0.5)',
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
  },
  refuseBtnText: { color: '#FFB0A0', fontWeight: '900' },
  center: { alignItems: 'center', flex: 1, gap: 8, justifyContent: 'center' },
  closeBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.9)',
    borderColor: 'rgba(232,243,255,0.3)',
    borderRadius: 999,
    borderWidth: 1,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  confirmBtn: {
    alignItems: 'center',
    backgroundColor: '#8DFF1A',
    borderColor: '#A6F16B',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  confirmText: { color: '#000A14', fontWeight: '900', textTransform: 'uppercase' },
  content: { flex: 1, gap: 6, width: '100%' },
  defyBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.12)',
    borderColor: 'rgba(141,255,26,0.5)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'center',
  },
  defyBtnText: { color: '#8DFF1A', fontWeight: '900' },
  disabled: { opacity: 0.45 },
  emptyTitle: { color: '#C9D7E5', fontWeight: '900' },
  fieldLabel: {
    color: '#63D6FF',
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  flex: { flex: 1 },
  header: { alignItems: 'center', flexDirection: 'row' },
  headerText: { flex: 1, minWidth: 0 },
  headerTitle: { color: '#FFFFFF', fontWeight: '900' },
  iconBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(3,18,30,0.78)',
    borderColor: 'rgba(220,235,255,0.45)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  input: { color: '#EAF3FF', flex: 1, fontWeight: '800' },
  inputBar: {
    alignItems: 'flex-end',
    backgroundColor: 'rgba(4,20,34,0.92)',
    borderColor: 'rgba(120,210,255,0.32)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    flexShrink: 0,
  },
  list: { flex: 1, minHeight: 0 },
  modalHeaderRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  modalOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,5,15,0.7)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: 'rgba(3,19,34,0.99)',
    borderColor: 'rgba(141,255,26,0.3)',
    borderRadius: 14,
    borderWidth: 1,
    maxHeight: '85%',
    width: '100%',
  },
  modalError: { color: '#FFB4B4', fontWeight: '800' },
  modalTitle: { color: '#FFFFFF', fontWeight: '900' },
  modalTitleGroup: { alignItems: 'center', flexDirection: 'row', flex: 1 },
  muted: { color: '#AFC7D8', fontWeight: '700' },
  pickerRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(3,18,31,0.72)',
    borderColor: 'rgba(99,214,255,0.3)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
  },
  pickerTap: { color: '#63D6FF', fontWeight: '800', marginLeft: 'auto' as never },
  pickerValue: { color: '#FFFFFF', flex: 1, fontWeight: '900' },
  pressed: { opacity: 0.72 },
  radio: {
    borderColor: '#63D6FF',
    borderRadius: 999,
    borderWidth: 2,
    height: 16,
    width: 16,
  },
  radioActive: { backgroundColor: '#8DFF1A', borderColor: '#8DFF1A' },
  screen: { flex: 1, overflow: 'hidden' },
  sendBtn: {
    alignItems: 'center',
    backgroundColor: '#8DFF1A',
    borderRadius: 999,
    justifyContent: 'center',
  },
  venueActive: { color: '#8DFF1A', fontWeight: '900' },
  venueRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.6)',
    borderColor: 'rgba(120,210,255,0.18)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
  },
  venueRowActive: {
    backgroundColor: 'rgba(141,255,26,0.08)',
    borderColor: 'rgba(141,255,26,0.4)',
  },
  venueText: { color: '#EAF3FF', fontWeight: '800' },
});
