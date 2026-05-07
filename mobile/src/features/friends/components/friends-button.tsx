import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Users } from 'lucide-react-native';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { getFriendCounts } from '@/features/friends/api/friends-api';
import { AppText } from '@/shared/components/app-text';
import type { GameScale } from '@/shared/layout/game-scale';

type FriendsButtonProps = {
  iconSize?: number;
  scale: GameScale;
  size?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function FriendsButton({
  iconSize = 16,
  scale,
  size = 30,
  style,
  testID,
}: FriendsButtonProps) {
  const { data } = useQuery({
    queryFn: getFriendCounts,
    queryKey: ['friend-counts'],
    retry: false,
    staleTime: 20_000,
  });

  // Red badge only for pending friend requests (invitations)
  const requestBadge = data?.pendingRequestCount ?? 0;
  // Green dot for unread messages
  const hasMessages = (data?.unreadMessageCount ?? 0) > 0;
  const resolvedSize = scale.s(size);

  return (
    <Pressable
      accessibilityLabel="Amis"
      accessibilityRole="button"
      onPress={() => router.push('/friends' as never)}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        {
          borderRadius: Math.round(resolvedSize / 2),
          height: resolvedSize,
          opacity: pressed ? 0.72 : 1,
          width: resolvedSize,
        },
        style,
      ]}>
      <Users color="#EAF3FF" size={scale.s(iconSize)} strokeWidth={2.5} />

      {/* Red badge: pending invitations */}
      {requestBadge > 0 ? (
        <View style={[styles.badge, { minWidth: scale.s(14), right: scale.s(-2), top: scale.s(-2) }]}>
          <AppText style={[styles.badgeText, { fontSize: scale.fs(7), lineHeight: scale.fs(9) }]}>
            {requestBadge > 9 ? '9+' : requestBadge}
          </AppText>
        </View>
      ) : hasMessages ? (
        /* Green dot: unread messages (no number, just indicator) */
        <View style={[styles.messageDot, { height: scale.s(8), right: scale.s(-1), top: scale.s(-1), width: scale.s(8) }]} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    backgroundColor: '#E55B38',
    borderColor: '#FFD5C8',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    paddingHorizontal: 3,
    paddingVertical: 1,
    position: 'absolute',
  },
  badgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  button: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.72)',
    borderColor: 'rgba(220,235,255,0.5)',
    borderWidth: 1,
    justifyContent: 'center',
  },
  messageDot: {
    backgroundColor: '#4BC06A',
    borderColor: '#000A14',
    borderRadius: 999,
    borderWidth: 1.5,
    position: 'absolute',
  },
});
