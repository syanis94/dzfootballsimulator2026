import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';

import { appConfig } from '@/core/config/env';
import { authTokenStorage } from '@/core/storage/auth-token-storage';

function getFriendsRealtimeUrl() {
  return appConfig.apiBaseUrl.replace(/\/api\/?$/, '');
}

// Single persistent socket for friends realtime — reconnects when userId changes
export function useFriendsSocket(userId: string | undefined) {
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    async function connect() {
      const token = await authTokenStorage.get();
      if (cancelled || !token) return;

      const socket = io(getFriendsRealtimeUrl(), {
        path: '/friends-ws',
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 2000,
      });

      socketRef.current = socket;

      const invalidateAll = () => {
        void queryClient.invalidateQueries({ queryKey: ['friends'] });
        void queryClient.invalidateQueries({ queryKey: ['friend-requests'] });
        void queryClient.invalidateQueries({ queryKey: ['friend-sent-requests'] });
        void queryClient.invalidateQueries({ queryKey: ['friend-counts'] });
        void queryClient.invalidateQueries({ queryKey: ['friend-search'] });
      };

      // New friend request received → refresh requests + counts
      socket.on('friend:request', () => {
        void queryClient.invalidateQueries({ queryKey: ['friend-requests'] });
        void queryClient.invalidateQueries({ queryKey: ['friend-counts'] });
      });

      // Friend accepted → refresh friends list + counts
      socket.on('friend:accepted', invalidateAll);

      // Friendly match challenge received
      socket.on('friend:challenge', () => {
        void queryClient.invalidateQueries({ queryKey: ['friend-challenges'] });
        void queryClient.invalidateQueries({ queryKey: ['manager-inbox'] });
      });

      // New message → refresh messages + counts
      socket.on('friend:message', (msg: { senderId: string }) => {
        void queryClient.invalidateQueries({ queryKey: ['friend-messages', msg.senderId] });
        void queryClient.invalidateQueries({ queryKey: ['friend-counts'] });
        void queryClient.invalidateQueries({ queryKey: ['friend-unread-per-friend'] });
      });

      // Presence
      socket.on('friend:online', () => {
        void queryClient.invalidateQueries({ queryKey: ['friends'] });
      });
      socket.on('friend:offline', () => {
        void queryClient.invalidateQueries({ queryKey: ['friends'] });
      });
    }

    void connect();

    return () => {
      cancelled = true;
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [userId, queryClient]);
}
