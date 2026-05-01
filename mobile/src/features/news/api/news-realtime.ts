import { useEffect } from 'react';
import { io } from 'socket.io-client';

import { appConfig } from '@/core/config/env';
import type { LeagueNewsArticle } from './news-api';

export function useLeagueNewsSocket(
  divisionId: string | undefined,
  onArticle: (article: LeagueNewsArticle) => void,
) {
  useEffect(() => {
    if (!divisionId) {
      return undefined;
    }

    const socket = io(getRealtimeBaseUrl(), {
      auth: {
        divisionId,
      },
      transports: ['websocket'],
    });

    socket.emit('league-news:join', { divisionId });
    socket.on('league-news:new', onArticle);

    return () => {
      socket.off('league-news:new', onArticle);
      socket.disconnect();
    };
  }, [divisionId, onArticle]);
}

export function getRealtimeBaseUrl() {
  return appConfig.apiBaseUrl.replace(/\/api\/?$/, '');
}
