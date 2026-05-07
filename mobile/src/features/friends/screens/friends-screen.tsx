import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Copy,
  Search,
  Swords,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Clipboard,
  FlatList,
  ImageBackground,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getCurrentUser } from '@/features/auth/api/auth-api';
import {
  buildFriendlyChallengeMessage,
  getFriendlyChallengeVenueLabel,
  parseFriendlyChallengeScheduledAt,
} from '@/features/friends/friendly-challenge-message';
import {
  acceptFriendRequest,
  getFriendRequests,
  getFriends,
  getSentRequests,
  getUnreadPerFriend,
  rejectFriendRequest,
  removeFriend,
  searchFriends,
  sendFriendChallenge,
  sendFriendMessage,
  sendFriendRequest,
  type FriendChallenge,
  type FriendRequest,
  type FriendUser,
} from '@/features/friends/api/friends-api';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');

type TabKey = 'friends' | 'requests' | 'search';

function textStyle(scale: GameScale, size: number, extra?: StyleProp<TextStyle>) {
  return [{ fontSize: scale.fs(size), lineHeight: scale.fs(size + 3) }, extra];
}

export function FriendsScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabKey>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFriend, setSelectedFriend] = useState<FriendUser | null>(null);

  const friendsQuery = useQuery({
    queryFn: getFriends,
    queryKey: ['friends'],
    refetchInterval: 10_000,
  });

  const unreadPerFriendQuery = useQuery({
    queryFn: getUnreadPerFriend,
    queryKey: ['friend-unread-per-friend'],
    refetchInterval: 8_000,
  });

  const requestsQuery = useQuery({
    enabled: activeTab === 'requests',
    queryFn: getFriendRequests,
    queryKey: ['friend-requests'],
  });

  const sentRequestsQuery = useQuery({
    enabled: activeTab === 'requests',
    queryFn: getSentRequests,
    queryKey: ['friend-sent-requests'],
  });

  const searchResultsQuery = useQuery({
    enabled: activeTab === 'search' && (searchQuery.length >= 2),
    queryFn: () => searchFriends(searchQuery),
    queryKey: ['friend-search', searchQuery],
    staleTime: 10_000,
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['friends'] });
    void queryClient.invalidateQueries({ queryKey: ['friend-requests'] });
    void queryClient.invalidateQueries({ queryKey: ['friend-sent-requests'] });
    void queryClient.invalidateQueries({ queryKey: ['friend-counts'] });
    void queryClient.invalidateQueries({ queryKey: ['friend-search'] });
    void queryClient.invalidateQueries({ queryKey: ['friend-unread-per-friend'] });
  };

  const acceptMutation = useMutation({
    mutationFn: (id: string) => acceptFriendRequest(id),
    onSuccess: invalidateAll,
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => rejectFriendRequest(id),
    onSuccess: invalidateAll,
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => removeFriend(id),
    onSuccess: () => { invalidateAll(); setSelectedFriend(null); },
  });

  const sendRequestMutation = useMutation({
    mutationFn: (code: string) => sendFriendRequest(code),
    onSuccess: invalidateAll,
    onError: () => { /* keep isSuccess=false */ },
  });

  const challengeMutation = useMutation({
    mutationFn: async (friend: FriendUser) => {
      if (!friend.clubId) {
        throw new Error('Ce manager n’a pas de club disponible pour une demande amicale.');
      }

      const response = await sendFriendChallenge(friend.clubId);
      const challenge = response.challenge;
      await sendFriendMessage(friend.id, buildFriendListChallengeMessage(challenge));
      return response;
    },
    onSuccess: (_, friend) => {
      void queryClient.invalidateQueries({ queryKey: ['friend-messages', friend.id] });
      void queryClient.invalidateQueries({ queryKey: ['friend-counts'] });
      setSelectedFriend(null);
    },
  });

  const [codeCopied, setCodeCopied] = useState(false);

  const currentUserQuery = useQuery({
    queryFn: getCurrentUser,
    queryKey: ['current-user'],
    staleTime: 300_000,
  });

  const myFriendCode = currentUserQuery.data?.user?.friendCode ?? '';

  const handleCopyCode = () => {
    if (!myFriendCode) return;
    Clipboard.setString(myFriendCode);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const friends = friendsQuery.data?.friends ?? [];
  const receivedRequests = requestsQuery.data?.requests ?? [];
  const sentRequests = sentRequestsQuery.data?.requests ?? [];
  const searchResults = searchResultsQuery.data?.results ?? [];

  const handleFriendPress = (friend: FriendUser) => {
    router.push({
      pathname: '/friends/chat',
      params: {
        friendClubId: friend.clubId ?? '',
        friendClubName: friend.clubName ?? '',
        friendId: friend.id,
        friendName: friend.managerName,
      },
    });
  };

  const handleFriendLongPress = (friend: FriendUser) => {
    setSelectedFriend(friend);
  };

  const tabCounts = {
    friends: friends.length,
    requests: receivedRequests.length,
  };

  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={['top','left','right']} style={styles.screen}>
        <View style={[styles.content, { gap: scale.s(8), paddingHorizontal: scale.sx(34), paddingTop: scale.sy(8) }]}>
          {/* Header */}
          <View style={[styles.header, { minHeight: scale.s(36) }]}>
            <Pressable
              accessibilityLabel="Retour"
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
              <AppText style={textStyle(scale, 8, styles.headerEyebrow)}>Social</AppText>
              <AppText numberOfLines={1} style={textStyle(scale, 18, styles.headerTitle)}>Amis</AppText>
            </View>
            <Pressable
              accessibilityLabel="Rechercher un ami"
              accessibilityRole="button"
              onPress={() => setActiveTab('search')}
              style={({ pressed }) => [
                styles.addButton,
                { height: scale.s(32), paddingHorizontal: scale.s(10) },
                pressed && styles.pressedSoft,
              ]}>
              <UserPlus color="#8DFF1A" size={scale.s(14)} strokeWidth={2.8} />
              <AppText style={textStyle(scale, 8, styles.addButtonText)}>Ajouter</AppText>
            </Pressable>
          </View>

          {/* My friend code banner */}
          {myFriendCode ? (
            <Pressable
              accessibilityLabel="Copier mon code ami"
              accessibilityRole="button"
              onPress={handleCopyCode}
              style={({ pressed }) => [
                styles.myCodeBanner,
                { padding: scale.s(10) },
                pressed && styles.pressedSoft,
              ]}>
              <View style={styles.myCodeLeft}>
                <AppText style={textStyle(scale, 7, styles.myCodeLabel)}>MON CODE AMI</AppText>
                <AppText style={textStyle(scale, 18, styles.myCodeValue)}>{myFriendCode}</AppText>
                <AppText style={textStyle(scale, 7, styles.myCodeHint)}>
                  Partage ce code pour que tes amis t'ajoutent
                </AppText>
              </View>
              <View style={[styles.myCodeCopyBtn, { padding: scale.s(7) }]}>
                <Copy color={codeCopied ? '#8DFF1A' : '#63D6FF'} size={scale.s(16)} strokeWidth={2.5} />
                <AppText style={textStyle(scale, 7, { color: codeCopied ? '#8DFF1A' : '#63D6FF', fontWeight: '800' })}>
                  {codeCopied ? 'Copié!' : 'Copier'}
                </AppText>
              </View>
            </Pressable>
          ) : null}

          {/* Tab bar */}
          <View style={[styles.tabBar, { gap: scale.s(5) }]}>
            <TabButton
              active={activeTab === 'friends'}
              count={tabCounts.friends}
              label="Amis"
              onPress={() => setActiveTab('friends')}
              scale={scale}
            />
            <TabButton
              active={activeTab === 'requests'}
              count={tabCounts.requests}
              label="Demandes"
              onPress={() => setActiveTab('requests')}
              scale={scale}
            />
            <TabButton
              active={activeTab === 'search'}
              label="Recherche"
              onPress={() => setActiveTab('search')}
              scale={scale}
            />
          </View>

          {/* Tab content */}
          {activeTab === 'friends' ? (
            <FriendsTab
              friends={friends}
              isLoading={friendsQuery.isLoading}
              onFriendLongPress={handleFriendLongPress}
              onFriendPress={handleFriendPress}
              scale={scale}
              unreadPerFriend={unreadPerFriendQuery.data?.unreadPerFriend ?? {}}
            />
          ) : activeTab === 'requests' ? (
            <RequestsTab
              acceptMutation={acceptMutation}
              isLoading={requestsQuery.isLoading}
              receivedRequests={receivedRequests}
              rejectMutation={rejectMutation}
              scale={scale}
              sentRequests={sentRequests}
            />
          ) : (
            <SearchTab
              acceptMutation={acceptMutation}
              isLoading={searchResultsQuery.isLoading || searchResultsQuery.isFetching}
              onSearch={setSearchQuery}
              rejectMutation={rejectMutation}
              results={searchResults}
              scale={scale}
              searchQuery={searchQuery}
              sendRequestMutation={sendRequestMutation}
            />
          )}
        </View>
      </SafeAreaView>

      {/* Friend action modal */}
      <FriendActionModal
        challengeMutation={challengeMutation}
        friend={selectedFriend}
        onClose={() => {
          challengeMutation.reset();
          setSelectedFriend(null);
        }}
        removeMutation={removeMutation}
        scale={scale}
      />

    </ImageBackground>
  );
}

function TabButton({
  active,
  count,
  label,
  onPress,
  scale,
}: {
  active: boolean;
  count?: number;
  label: string;
  onPress: () => void;
  scale: GameScale;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="tab"
      onPress={onPress}
      style={[
        styles.tab,
        { paddingHorizontal: scale.s(12), paddingVertical: scale.s(5) },
        active && styles.tabActive,
      ]}>
      <AppText style={textStyle(scale, 9, active ? styles.tabTextActive : styles.tabText)}>
        {label}{count !== undefined ? ` (${count})` : ''}
      </AppText>
    </Pressable>
  );
}

function FriendsTab({
  friends,
  isLoading,
  onFriendLongPress,
  onFriendPress,
  scale,
  unreadPerFriend,
}: {
  friends: FriendUser[];
  isLoading: boolean;
  onFriendLongPress: (friend: FriendUser) => void;
  onFriendPress: (friend: FriendUser) => void;
  scale: GameScale;
  unreadPerFriend: Record<string, number>;
}) {
  if (isLoading) {
    return (
      <View style={styles.emptyState}>
        <ActivityIndicator color="#8DFF1A" />
      </View>
    );
  }

  if (friends.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Users color="#AFC7D8" size={scale.s(28)} strokeWidth={1.5} />
        <AppText style={textStyle(scale, 10, styles.emptyStateTitle)}>Aucun ami</AppText>
        <AppText style={textStyle(scale, 8, styles.mutedText)}>
          Ajoutez des amis via leur code ou la recherche.
        </AppText>
      </View>
    );
  }

  return (
    <FlatList
      data={friends}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <FriendRow
          friend={item}
          onLongPress={() => onFriendLongPress(item)}
          onPress={() => onFriendPress(item)}
          scale={scale}
          unreadCount={unreadPerFriend[item.id] ?? 0}
        />
      )}
      showsVerticalScrollIndicator={false}
      style={styles.listContainer}
      contentContainerStyle={{ gap: scale.s(3) }}
    />
  );
}

function FriendRow({
  friend,
  onLongPress,
  onPress,
  scale,
  unreadCount,
}: {
  friend: FriendUser;
  onLongPress: () => void;
  onPress: () => void;
  scale: GameScale;
  unreadCount?: number;
}) {
  return (
    <Pressable
      accessibilityLabel={`Ouvrir conversation avec ${friend.managerName}`}
      accessibilityRole="button"
      onLongPress={onLongPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.friendRow,
        { gap: scale.s(8), minHeight: scale.s(42), padding: scale.s(8) },
        pressed && styles.pressedSoft,
      ]}>
      {/* Online dot */}
      <View style={[styles.onlineDot, friend.isOnline ? styles.onlineDotActive : styles.onlineDotInactive]} />
      {/* Info */}
      <View style={styles.friendRowText}>
        <AppText numberOfLines={1} style={textStyle(scale, 10, styles.friendName)}>
          {friend.managerName}
        </AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.friendMeta)}>
          {friend.clubName ?? 'Aucun club'}
          {friend.divisionName ? ` · ${friend.divisionName}` : ''}
        </AppText>
      </View>
      {/* Right side: unread badge OR online label */}
      {(unreadCount ?? 0) > 0 ? (
        <View style={[styles.unreadBadge, { minWidth: scale.s(18), height: scale.s(18) }]}>
          <AppText style={textStyle(scale, 7, styles.unreadBadgeText)}>
            {(unreadCount ?? 0) > 9 ? '9+' : unreadCount}
          </AppText>
        </View>
      ) : friend.isOnline ? (
        <AppText style={textStyle(scale, 7, styles.onlineLabel)}>En ligne</AppText>
      ) : null}
    </Pressable>
  );
}

function RequestsTab({
  acceptMutation,
  isLoading,
  receivedRequests,
  rejectMutation,
  scale,
  sentRequests,
}: {
  acceptMutation: { isPending: boolean; mutate: (id: string) => void };
  isLoading: boolean;
  receivedRequests: FriendRequest[];
  rejectMutation: { isPending: boolean; mutate: (id: string) => void };
  scale: GameScale;
  sentRequests: FriendRequest[];
}) {
  if (isLoading) {
    return (
      <View style={styles.emptyState}>
        <ActivityIndicator color="#8DFF1A" />
      </View>
    );
  }

  if (receivedRequests.length === 0 && sentRequests.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Users color="#AFC7D8" size={scale.s(28)} strokeWidth={1.5} />
        <AppText style={textStyle(scale, 10, styles.emptyStateTitle)}>Aucune demande</AppText>
        <AppText style={textStyle(scale, 8, styles.mutedText)}>
          Les demandes recues et envoyees apparaitront ici.
        </AppText>
      </View>
    );
  }

  return (
    <FlatList
      data={[
        ...receivedRequests.map((r) => ({ ...r, type: 'received' as const })),
        ...sentRequests.map((r) => ({ ...r, type: 'sent' as const })),
      ]}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <RequestRow
          acceptMutation={acceptMutation}
          rejectMutation={rejectMutation}
          request={item}
          scale={scale}
          type={item.type}
        />
      )}
      showsVerticalScrollIndicator={false}
      style={styles.listContainer}
      contentContainerStyle={{ gap: scale.s(3) }}
    />
  );
}

function RequestRow({
  acceptMutation,
  rejectMutation,
  request,
  scale,
  type,
}: {
  acceptMutation: { isPending: boolean; mutate: (id: string) => void };
  rejectMutation: { isPending: boolean; mutate: (id: string) => void };
  request: FriendRequest;
  scale: GameScale;
  type: 'received' | 'sent';
}) {
  const user = type === 'received' ? request.requester : request.receiver;

  return (
    <View style={[styles.requestRow, { gap: scale.s(6), minHeight: scale.s(42), padding: scale.s(7) }, type === 'sent' && styles.requestRowSent]}>
      <View style={styles.friendRowText}>
        <AppText numberOfLines={1} style={textStyle(scale, 10, styles.friendName)}>
          {user.managerName}
        </AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.friendMeta)}>
          {user.clubName ?? 'Aucun club'}
          {type === 'sent' ? ' - Envoyee' : ''}
        </AppText>
      </View>
      {type === 'received' ? (
        <View style={[styles.requestActions, { gap: scale.s(5) }]}>
          <Pressable
            accessibilityLabel="Accepter"
            accessibilityRole="button"
            disabled={acceptMutation.isPending}
            onPress={() => acceptMutation.mutate(request.id)}
            style={({ pressed }) => [
              styles.acceptButton,
              { minHeight: scale.s(26), paddingHorizontal: scale.s(10) },
              pressed && styles.pressedSoft,
            ]}>
            <AppText style={textStyle(scale, 8, styles.acceptButtonText)}>Accepter</AppText>
          </Pressable>
          <Pressable
            accessibilityLabel="Refuser"
            accessibilityRole="button"
            disabled={rejectMutation.isPending}
            onPress={() => rejectMutation.mutate(request.id)}
            style={({ pressed }) => [
              styles.rejectButton,
              { minHeight: scale.s(26), paddingHorizontal: scale.s(10) },
              pressed && styles.pressedSoft,
            ]}>
            <AppText style={textStyle(scale, 8, styles.rejectButtonText)}>Refuser</AppText>
          </Pressable>
        </View>
      ) : (
        <AppText style={textStyle(scale, 8, styles.sentLabel)}>En attente</AppText>
      )}
    </View>
  );
}

const FRIEND_CODE_LENGTH = 8;

export function normalizeFriendSearchInput(text: string) {
  const withoutLeadingSpaces = text.replace(/^\s+/, '');
  const isCompactCodeCandidate =
    withoutLeadingSpaces.length <= FRIEND_CODE_LENGTH &&
    /^[A-Za-z0-9]*$/.test(withoutLeadingSpaces);

  return isCompactCodeCandidate ? withoutLeadingSpaces.toUpperCase() : withoutLeadingSpaces;
}

export function resolveFriendRemovalId(friend: Pick<FriendUser, 'friendshipId' | 'id'>) {
  return friend.friendshipId ?? friend.id;
}

function buildFriendListChallengeMessage(challenge: FriendChallenge) {
  return buildFriendlyChallengeMessage({
    challengeId: challenge.id,
    scheduledAt: parseFriendlyChallengeScheduledAt(challenge.scheduledAt),
    venueLabel: getFriendlyChallengeVenueLabel(challenge.venue),
  });
}

function SearchTab({
  acceptMutation,
  isLoading,
  onSearch,
  rejectMutation,
  results,
  scale,
  searchQuery,
  sendRequestMutation,
}: {
  acceptMutation: { isPending: boolean; mutate: (id: string) => void };
  isLoading: boolean;
  onSearch: (query: string) => void;
  rejectMutation: { isPending: boolean; mutate: (id: string) => void };
  results: FriendUser[];
  scale: GameScale;
  searchQuery: string;
  sendRequestMutation: { isPending: boolean; isSuccess: boolean; mutate: (code: string) => void; reset: () => void };
}) {
  const isCodeSearch = searchQuery.length === FRIEND_CODE_LENGTH;
  const isTyping = searchQuery.length > 0 && searchQuery.length < 2;
  const noInput = searchQuery.length === 0;
  const codeResult = isCodeSearch && results.length === 1 ? results[0] : null;

  return (
    <View style={styles.searchContainer}>
      {/* Search input */}
      <View style={[styles.searchBar, { minHeight: scale.s(38), paddingHorizontal: scale.s(10) }]}>
        <Search color="#AFC7D8" size={scale.s(14)} strokeWidth={2.5} />
        <TextInput
          autoCapitalize="characters"
          autoCorrect={false}
          onChangeText={(text) => {
            sendRequestMutation.reset();
            onSearch(normalizeFriendSearchInput(text));
          }}
          placeholder="Code ami (ex: KM4X7B2R) ou nom..."
          placeholderTextColor="#5A7A8C"
          style={[styles.searchInput, { fontSize: scale.fs(10) }]}
          value={searchQuery}
        />
        {searchQuery.length > 0 ? (
          <Pressable
            accessibilityLabel="Effacer la recherche"
            accessibilityRole="button"
            onPress={() => { onSearch(''); sendRequestMutation.reset(); }}>
            <X color="#AFC7D8" size={scale.s(12)} strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </View>

      {/* Code length indicator when typing a code */}
      {searchQuery.length > 0 && searchQuery.length <= FRIEND_CODE_LENGTH ? (
        <View style={[styles.codeLengthRow, { marginTop: scale.s(4) }]}>
          {Array.from({ length: FRIEND_CODE_LENGTH }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.codeDot,
                { height: scale.s(4), width: scale.s(4) },
                i < searchQuery.length ? styles.codeDotFilled : styles.codeDotEmpty,
              ]}
            />
          ))}
          <AppText style={textStyle(scale, 7, styles.codeHintText)}>
            {isCodeSearch ? 'Recherche en cours...' : `${searchQuery.length}/${FRIEND_CODE_LENGTH} — code ami`}
          </AppText>
        </View>
      ) : null}

      {/* States */}
      {isLoading ? (
        <View style={styles.emptyState}>
          <ActivityIndicator color="#8DFF1A" size="small" />
          <AppText style={textStyle(scale, 8, styles.mutedText)}>Recherche...</AppText>
        </View>

      ) : noInput ? (
        <View style={styles.emptyState}>
          <Users color="#AFC7D8" size={scale.s(28)} strokeWidth={1.5} />
          <AppText style={textStyle(scale, 10, styles.emptyStateTitle)}>Trouver un ami</AppText>
          <AppText style={textStyle(scale, 8, styles.mutedText)}>
            Entre un code ami (8 caractères) ou un nom de manager.
          </AppText>
        </View>

      ) : isTyping ? (
        <View style={styles.emptyState}>
          <AppText style={textStyle(scale, 8, styles.mutedText)}>Continue de taper...</AppText>
        </View>

      ) : isCodeSearch && codeResult ? (
        /* Code exact trouvé — résultat mis en avant */
        <View style={[styles.codeResultCard, { padding: scale.s(12), marginTop: scale.s(4) }]}>
          <View style={[styles.codeResultBadge, { marginBottom: scale.s(6) }]}>
            <AppText style={textStyle(scale, 7, styles.codeResultBadgeText)}>MANAGER TROUVÉ</AppText>
          </View>
          <View style={styles.codeResultInfo}>
            <View style={[styles.onlineDot, codeResult.isOnline ? styles.onlineDotActive : styles.onlineDotInactive]} />
            <View style={styles.codeResultText}>
              <AppText style={textStyle(scale, 14, styles.codeResultName)}>{codeResult.managerName}</AppText>
              <AppText style={textStyle(scale, 8, styles.codeResultClub)}>
                {codeResult.clubName ?? 'Aucun club'}
                {codeResult.divisionName ? ` · ${codeResult.divisionName}` : ''}
              </AppText>
              <AppText style={textStyle(scale, 7, styles.codeResultCode)}>Code: {codeResult.friendCode}</AppText>
            </View>
          </View>
          {/* Already friends */}
          {codeResult.friendshipStatus === 'ACCEPTED' ? (
            <View style={[styles.inviteSuccessBtn, { marginTop: scale.s(10), minHeight: scale.s(36) }]}>
              <AppText style={textStyle(scale, 9, styles.inviteSuccessBtnText)}>✓ Déjà ami</AppText>
            </View>

          ) : codeResult.theyInvitedYou && codeResult.friendshipId ? (
            /* They already sent ME a request — show Accept/Reject */
            <View style={[{ gap: scale.s(6), marginTop: scale.s(10), flexDirection: 'row' }]}>
              <Pressable
                accessibilityLabel={`Accepter ${codeResult.managerName}`}
                accessibilityRole="button"
                disabled={acceptMutation.isPending}
                onPress={() => acceptMutation.mutate(codeResult.friendshipId!)}
                style={({ pressed }) => [
                  styles.inviteBtn,
                  { flex: 1, minHeight: scale.s(38) },
                  pressed && styles.pressedSoft,
                  acceptMutation.isPending && styles.disabledAction,
                ]}>
                {acceptMutation.isPending
                  ? <ActivityIndicator color="#000A14" size="small" />
                  : <UserPlus color="#000A14" size={scale.s(14)} strokeWidth={2.8} />}
                <AppText style={textStyle(scale, 10, styles.inviteBtnText)}>
                  {acceptMutation.isPending ? '...' : 'Accepter'}
                </AppText>
              </Pressable>
              <Pressable
                accessibilityLabel="Refuser"
                accessibilityRole="button"
                disabled={rejectMutation.isPending}
                onPress={() => rejectMutation.mutate(codeResult.friendshipId!)}
                style={({ pressed }) => [
                  styles.rejectBtn,
                  { flex: 1, minHeight: scale.s(38) },
                  pressed && styles.pressedSoft,
                  rejectMutation.isPending && styles.disabledAction,
                ]}>
                <AppText style={textStyle(scale, 10, styles.rejectBtnText)}>
                  {rejectMutation.isPending ? '...' : 'Refuser'}
                </AppText>
              </Pressable>
            </View>

          ) : codeResult.friendshipStatus === 'PENDING' ? (
            /* I already sent them a request */
            <View style={[styles.inviteSuccessBtn, { marginTop: scale.s(10), minHeight: scale.s(36) }]}>
              <AppText style={textStyle(scale, 9, styles.inviteSuccessBtnText)}>✓ Demande envoyée</AppText>
            </View>

          ) : sendRequestMutation.isSuccess ? (
            <View style={[styles.inviteSuccessBtn, { marginTop: scale.s(10), minHeight: scale.s(36) }]}>
              <AppText style={textStyle(scale, 9, styles.inviteSuccessBtnText)}>✓ Demande envoyée!</AppText>
            </View>
          ) : (
            <Pressable
              accessibilityLabel={`Inviter ${codeResult.managerName}`}
              accessibilityRole="button"
              disabled={sendRequestMutation.isPending}
              onPress={() => sendRequestMutation.mutate(codeResult.friendCode)}
              style={({ pressed }) => [
                styles.inviteBtn,
                { marginTop: scale.s(10), minHeight: scale.s(38) },
                pressed && styles.pressedSoft,
                sendRequestMutation.isPending && styles.disabledAction,
              ]}>
              {sendRequestMutation.isPending ? (
                <ActivityIndicator color="#000A14" size="small" />
              ) : (
                <UserPlus color="#000A14" size={scale.s(16)} strokeWidth={2.8} />
              )}
              <AppText style={textStyle(scale, 11, styles.inviteBtnText)}>
                {sendRequestMutation.isPending ? 'Envoi...' : 'Inviter à devenir ami'}
              </AppText>
            </Pressable>
          )}
        </View>

      ) : isCodeSearch && results.length === 0 ? (
        <View style={styles.emptyState}>
          <AppText style={textStyle(scale, 10, styles.emptyStateTitle)}>Code introuvable</AppText>
          <AppText style={textStyle(scale, 8, styles.mutedText)}>
            Aucun manager ne possède ce code. Vérifie avec ton ami.
          </AppText>
        </View>

      ) : results.length === 0 ? (
        <View style={styles.emptyState}>
          <AppText style={textStyle(scale, 10, styles.emptyStateTitle)}>Aucun résultat</AppText>
          <AppText style={textStyle(scale, 8, styles.mutedText)}>
            Aucun manager ne correspond à cette recherche.
          </AppText>
        </View>

      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <SearchResultRow
              acceptMutation={acceptMutation}
              onAdd={() => sendRequestMutation.mutate(item.friendCode)}
              result={item}
              scale={scale}
              sending={sendRequestMutation.isPending}
            />
          )}
          showsVerticalScrollIndicator={false}
          style={styles.listContainer}
          contentContainerStyle={{ gap: scale.s(3), paddingTop: scale.s(4) }}
        />
      )}
    </View>
  );
}

function SearchResultRow({
  acceptMutation,
  onAdd,
  result,
  scale,
  sending,
}: {
  acceptMutation: { isPending: boolean; mutate: (id: string) => void };
  onAdd: () => void;
  result: FriendUser;
  scale: GameScale;
  sending: boolean;
}) {
  const isAccepted = result.friendshipStatus === 'ACCEPTED';
  const isPending = result.friendshipStatus === 'PENDING';
  const canAccept = Boolean(result.theyInvitedYou && result.friendshipId);
  const disabled = sending || isAccepted || (isPending && !canAccept) || acceptMutation.isPending;
  const actionLabel = isAccepted
    ? 'Déjà ami'
    : canAccept
      ? 'Accepter'
      : isPending
        ? 'Envoyée'
        : 'Ajouter';

  return (
    <View style={[styles.friendRow, { gap: scale.s(8), minHeight: scale.s(38), padding: scale.s(7) }]}>
      <View style={[styles.onlineDot, result.isOnline ? styles.onlineDotActive : styles.onlineDotInactive]} />
      <View style={styles.friendRowText}>
        <AppText numberOfLines={1} style={textStyle(scale, 10, styles.friendName)}>
          {result.managerName}
        </AppText>
        <AppText numberOfLines={1} style={textStyle(scale, 7, styles.friendMeta)}>
          {result.clubName ?? 'Aucun club'}
          {result.divisionName ? ` - ${result.divisionName}` : ''}
        </AppText>
      </View>
      <Pressable
        accessibilityLabel={canAccept ? `Accepter ${result.managerName}` : `Ajouter ${result.managerName}`}
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => {
          if (canAccept && result.friendshipId) {
            acceptMutation.mutate(result.friendshipId);
            return;
          }
          onAdd();
        }}
        style={({ pressed }) => [
          styles.addFriendButton,
          { minHeight: scale.s(26), paddingHorizontal: scale.s(10) },
          pressed && styles.pressedSoft,
          disabled && styles.disabledAction,
        ]}>
        <UserPlus color="#000A14" size={scale.s(11)} strokeWidth={2.8} />
        <AppText style={textStyle(scale, 8, styles.addFriendButtonText)}>{actionLabel}</AppText>
      </Pressable>
    </View>
  );
}

function FriendActionModal({
  challengeMutation,
  friend,
  onClose,
  removeMutation,
  scale,
}: {
  challengeMutation: { error: unknown; isPending: boolean; mutate: (friend: FriendUser) => void };
  friend: FriendUser | null;
  onClose: () => void;
  removeMutation: { isPending: boolean; mutate: (id: string) => void };
  scale: GameScale;
}) {
  const challengeErrorMessage = challengeMutation.error instanceof Error ? challengeMutation.error.message : null;

  return (
    <Modal animationType="fade" transparent visible={Boolean(friend)} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        {friend ? (
          <View style={[styles.modalCard, { maxWidth: scale.s(360), padding: scale.s(12) }]}>
            <View style={styles.modalHeader}>
              <AppText style={textStyle(scale, 13, styles.modalTitle)}>{friend.managerName}</AppText>
              <Pressable
                accessibilityLabel="Fermer"
                accessibilityRole="button"
                onPress={onClose}
                style={styles.modalCloseButton}>
                <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.6} />
              </Pressable>
            </View>

            <AppText style={textStyle(scale, 8, styles.modalSubtitle)}>
              {friend.clubName ?? 'Aucun club'}{friend.divisionName ? ` - ${friend.divisionName}` : ''}
            </AppText>

            <View style={[styles.modalActions, { gap: scale.s(6), marginTop: scale.s(10) }]}>
              {friend.clubId ? (
                <Pressable
                  accessibilityLabel="Demande match amical"
                  accessibilityRole="button"
                  disabled={challengeMutation.isPending}
                  onPress={() => challengeMutation.mutate(friend)}
                  style={({ pressed }) => [
                    styles.challengeButton,
                    { minHeight: scale.s(34) },
                    pressed && styles.pressedSoft,
                    challengeMutation.isPending && styles.disabledAction,
                  ]}>
                  <Swords color="#000A14" size={scale.s(14)} strokeWidth={2.5} />
                  <AppText style={textStyle(scale, 9, styles.challengeButtonText)}>Demande match amical</AppText>
                </Pressable>
              ) : null}
              {challengeErrorMessage ? (
                <AppText style={textStyle(scale, 8, styles.modalErrorText)}>{challengeErrorMessage}</AppText>
              ) : null}
              <Pressable
                accessibilityLabel="Supprimer cet ami"
                accessibilityRole="button"
                disabled={removeMutation.isPending}
                onPress={() => removeMutation.mutate(resolveFriendRemovalId(friend))}
                style={({ pressed }) => [
                  styles.removeButton,
                  { minHeight: scale.s(34) },
                  pressed && styles.pressedSoft,
                  removeMutation.isPending && styles.disabledAction,
                ]}>
                <Trash2 color="#FFB4B4" size={scale.s(14)} strokeWidth={2.5} />
                <AppText style={textStyle(scale, 9, styles.removeButtonText)}>Supprimer</AppText>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  codeLengthRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  codeDot: {
    borderRadius: 999,
  },
  codeDotFilled: {
    backgroundColor: '#8DFF1A',
  },
  codeDotEmpty: {
    backgroundColor: 'rgba(141,255,26,0.2)',
  },
  codeHintText: {
    color: '#8A9BB0',
    fontWeight: '700',
    marginLeft: 4,
  },
  codeResultCard: {
    backgroundColor: 'rgba(141,255,26,0.06)',
    borderColor: 'rgba(141,255,26,0.35)',
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  codeResultBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(141,255,26,0.15)',
    borderColor: 'rgba(141,255,26,0.4)',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  codeResultBadgeText: {
    color: '#8DFF1A',
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  codeResultInfo: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  codeResultText: {
    flex: 1,
    gap: 2,
  },
  codeResultName: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  codeResultClub: {
    color: '#AFC7D8',
    fontWeight: '700',
  },
  codeResultCode: {
    color: '#63D6FF',
    fontWeight: '800',
    letterSpacing: 1,
  },
  inviteBtn: {
    alignItems: 'center',
    backgroundColor: '#8DFF1A',
    borderColor: '#A6F16B',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  inviteBtnText: {
    color: '#000A14',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  rejectBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(229,91,56,0.18)',
    borderColor: 'rgba(229,91,56,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
  },
  rejectBtnText: {
    color: '#FFB0A0',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  inviteSuccessBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.12)',
    borderColor: 'rgba(141,255,26,0.4)',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
  },
  inviteSuccessBtnText: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  myCodeBanner: {
    alignItems: 'center',
    backgroundColor: 'rgba(99,214,255,0.08)',
    borderColor: 'rgba(99,214,255,0.35)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  myCodeLeft: {
    flex: 1,
    gap: 2,
  },
  myCodeLabel: {
    color: '#63D6FF',
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  myCodeValue: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 3,
  },
  myCodeHint: {
    color: '#8A9BB0',
    fontWeight: '700',
  },
  myCodeCopyBtn: {
    alignItems: 'center',
    borderColor: 'rgba(99,214,255,0.25)',
    borderLeftWidth: 1,
    gap: 3,
  },
  acceptButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(75,192,106,0.28)',
    borderColor: 'rgba(75,192,106,0.65)',
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: 'center',
  },
  acceptButtonText: {
    color: '#A8FFBA',
    fontWeight: '900',
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,255,26,0.12)',
    borderColor: 'rgba(141,255,26,0.55)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#8DFF1A',
    fontWeight: '900',
  },
  addFriendButton: {
    alignItems: 'center',
    backgroundColor: '#8DFF1A',
    borderRadius: 6,
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'center',
  },
  addFriendButtonText: {
    color: '#000A14',
    fontWeight: '900',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,8,18,0.42)',
  },
  background: {
    flex: 1,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(3,18,30,0.78)',
    borderColor: 'rgba(220,235,255,0.45)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  challengeButton: {
    alignItems: 'center',
    backgroundColor: '#8DFF1A',
    borderRadius: 7,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
  },
  challengeButtonText: {
    color: '#000A14',
    fontWeight: '900',
  },
  codeInput: {
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(120,210,255,0.32)',
    borderRadius: 7,
    borderWidth: 1,
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '800',
    paddingHorizontal: 10,
  },
  codeInputRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  content: {
    flex: 1,
    width: '100%',
  },
  disabledAction: {
    opacity: 0.48,
  },
  emptyState: {
    alignItems: 'center',
    flex: 1,
    gap: 6,
    justifyContent: 'center',
    paddingVertical: 28,
  },
  emptyStateTitle: {
    color: '#C9D7E5',
    fontWeight: '900',
  },
  friendMeta: {
    color: '#AFC7D8',
    fontWeight: '700',
  },
  friendName: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  friendRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,20,34,0.9)',
    borderColor: 'rgba(120,210,255,0.22)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
  },
  friendRowText: {
    flex: 1,
    minWidth: 0,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  headerEyebrow: {
    color: '#8DFF1A',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  listContainer: {
    flex: 1,
    minHeight: 0,
  },
  modalActions: {},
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
    gap: 4,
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
  modalErrorText: {
    color: '#FFB4B4',
    fontWeight: '800',
    textAlign: 'center',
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
  mutedText: {
    color: '#AFC7D8',
    fontWeight: '700',
    textAlign: 'center',
  },
  onlineDot: {
    borderRadius: 999,
    height: 10,
    width: 10,
  },
  onlineDotActive: {
    backgroundColor: '#8DFF1A',
  },
  onlineDotInactive: {
    backgroundColor: '#5A7A8C',
  },
  onlineLabel: {
    color: '#8DFF1A',
    fontWeight: '800',
  },
  unreadBadge: {
    alignItems: 'center',
    backgroundColor: '#E55B38',
    borderColor: '#FFD5C8',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  removeBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(229,91,56,0.18)',
    borderColor: 'rgba(229,91,56,0.5)',
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: 'center',
  },
  removeBtnText: {
    color: '#FFB0A0',
    fontWeight: '900',
  },
  pressedSoft: {
    opacity: 0.72,
  },
  rejectButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(229,91,56,0.22)',
    borderColor: 'rgba(229,91,56,0.55)',
    borderRadius: 6,
    borderWidth: 1,
    justifyContent: 'center',
  },
  rejectButtonText: {
    color: '#FFB0A0',
    fontWeight: '900',
  },
  removeButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(229,91,56,0.18)',
    borderColor: 'rgba(229,91,56,0.45)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
  },
  removeButtonText: {
    color: '#FFB4B4',
    fontWeight: '900',
  },
  requestActions: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  requestRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,20,34,0.9)',
    borderColor: 'rgba(120,210,255,0.22)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
  },
  requestRowSent: {
    opacity: 0.6,
  },
  screen: {
    flex: 1,
    overflow: 'hidden',
  },
  searchBar: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(120,210,255,0.32)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
  },
  searchContainer: {
    flex: 1,
    gap: 6,
    minHeight: 0,
  },
  searchInput: {
    color: '#EAF3FF',
    flex: 1,
    fontWeight: '800',
  },
  sendCodeButton: {
    alignItems: 'center',
    backgroundColor: '#8DFF1A',
    borderRadius: 7,
    justifyContent: 'center',
  },
  sendCodeButtonText: {
    color: '#000A14',
    fontWeight: '900',
  },
  sentLabel: {
    color: '#AFC7D8',
    fontWeight: '800',
  },
  tab: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.6)',
    borderColor: 'rgba(120,210,255,0.18)',
    borderRadius: 999,
    borderWidth: 1,
  },
  tabActive: {
    backgroundColor: 'rgba(99,214,255,0.18)',
    borderColor: 'rgba(99,214,255,0.55)',
  },
  tabBar: {
    flexDirection: 'row',
    flexShrink: 0,
  },
  tabText: {
    color: '#AFC7D8',
    fontWeight: '800',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
});
