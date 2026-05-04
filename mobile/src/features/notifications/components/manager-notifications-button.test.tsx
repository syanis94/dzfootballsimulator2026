import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import {
  getManagerInbox,
  markManagerInboxRead,
  respondToManagerInboxMessage,
  type ManagerInboxResponse,
} from '@/features/notifications/manager-inbox-api';
import { createGameScale } from '@/shared/layout/game-scale';

import { ManagerNotificationsButton } from './manager-notifications-button';

jest.mock('@/features/notifications/manager-inbox-api', () => {
  const actual = jest.requireActual('@/features/notifications/manager-inbox-api');
  return {
    ...actual,
    getManagerInbox: jest.fn(),
    markManagerInboxRead: jest.fn(),
    respondToManagerInboxMessage: jest.fn(),
  };
});

const inboxResponse: ManagerInboxResponse = {
  inbox: {
    items: [
      {
        actionLabel: 'Calmer joueur',
        body: 'Le joueur veut une discussion avec le manager.',
        category: 'PLAYER_MORALE',
        createdAt: '2026-05-04T12:00:00.000Z',
        fingerprint: 'player-morale:p-1',
        id: 'message-1',
        priority: 'HIGH',
        readAt: null,
        resolvedAt: null,
        source: 'Vestiaire',
        summary: 'Moral bas, le joueur veut parler au coach.',
        title: 'Karim Bouali veut quitter le groupe',
        updatedAt: '2026-05-04T12:00:00.000Z',
      },
      {
        actionLabel: 'Préparer conférence',
        body: 'Les journalistes attendent une prise de parole.',
        category: 'PRESS',
        createdAt: '2026-05-04T10:30:00.000Z',
        fingerprint: 'press:pre-match:fixture-1',
        id: 'message-2',
        priority: 'MEDIUM',
        readAt: '2026-05-04T11:00:00.000Z',
        resolvedAt: null,
        source: 'Presse',
        summary: 'Conférence avant match à préparer.',
        title: 'Conférence de presse avant la prochaine journée',
        updatedAt: '2026-05-04T10:30:00.000Z',
      },
    ],
    playerCount: 1,
    socialCount: 0,
    unreadCount: 1,
    urgentCount: 1,
  },
};

function TestProviders({ children }: PropsWithChildren) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        gcTime: 0,
        retry: false,
      },
    },
  });

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('ManagerNotificationsButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getManagerInbox).mockResolvedValue(inboxResponse);
    jest.mocked(markManagerInboxRead).mockResolvedValue({
      inbox: {
        ...inboxResponse.inbox,
        items: inboxResponse.inbox.items.map((item) => ({
          ...item,
          readAt: item.readAt ?? '2026-05-04T12:05:00.000Z',
        })),
        unreadCount: 0,
        urgentCount: 0,
      },
    });
    jest.mocked(respondToManagerInboxMessage).mockResolvedValue({
      inbox: {
        ...inboxResponse.inbox,
        items: inboxResponse.inbox.items.slice(1),
        playerCount: 0,
        unreadCount: 0,
        urgentCount: 0,
      },
    });
  });

  it('opens the database-backed inbox and marks unread messages as read', async () => {
    const scale = createGameScale(844, 390);

    render(<ManagerNotificationsButton scale={scale} />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Notifications (1)' }));

    expect(await screen.findByTestId('manager-notifications-modal')).toBeTruthy();
    expect(screen.getByText('Karim Bouali veut quitter le groupe')).toBeTruthy();
    expect(screen.getByText('Conférence de presse avant la prochaine journée')).toBeTruthy();

    await waitFor(() => {
      expect(markManagerInboxRead).toHaveBeenCalledWith({ messageIds: ['message-1'] });
    });
  });

  it('opens a notification email and lets the manager answer it', async () => {
    const scale = createGameScale(844, 390);

    render(<ManagerNotificationsButton scale={scale} />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Notifications (1)' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir mail Karim Bouali veut quitter le groupe' }));

    expect(await screen.findByTestId('manager-inbox-message-modal')).toBeTruthy();
    expect(screen.getByText('Le joueur veut une discussion avec le manager.')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Encourager' }));

    await waitFor(() => {
      expect(respondToManagerInboxMessage).toHaveBeenCalledWith({
        action: 'ENCOURAGE_PLAYER',
        messageId: 'message-1',
      });
    });
  });
});
