import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { PropsWithChildren } from 'react';

import {
  getManagerInbox,
  markManagerInboxRead,
  respondToManagerInboxMessage,
  type ManagerInboxResponse,
} from '@/features/notifications/manager-inbox-api';
import { createGameScale } from '@/shared/layout/game-scale';

import { ManagerNotificationsButton } from './manager-notifications-button';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
  },
}));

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

  it('opens generated boost emails directly on the installation detail screen', async () => {
    const scale = createGameScale(844, 390);
    const boostInboxResponse: ManagerInboxResponse = {
      inbox: {
        items: [
          {
            actionLabel: 'Voir',
            body: "Boost soins +3 est prêt dans l'infirmerie.",
            category: 'TEAM_MORALE',
            createdAt: '2026-05-07T09:00:00.000Z',
            fingerprint: 'facility-boost:CARE:2026-05-07',
            id: 'boost-mail-1',
            metadata: {
              boostType: 'CARE',
              route: '/club/installations/infirmary',
              source: 'FACILITY_BOOST',
            },
            priority: 'MEDIUM',
            readAt: null,
            resolvedAt: null,
            source: 'Installations',
            summary: "Boost soins +3 généré. Récupération disponible dans l'infirmerie.",
            title: 'Boost soins disponible',
            updatedAt: '2026-05-07T09:00:00.000Z',
          },
        ],
        playerCount: 0,
        socialCount: 0,
        unreadCount: 1,
        urgentCount: 0,
      },
    };
    jest.mocked(getManagerInbox).mockResolvedValue(boostInboxResponse);
    jest.mocked(markManagerInboxRead).mockResolvedValue({
      inbox: {
        ...boostInboxResponse.inbox,
        items: boostInboxResponse.inbox.items.map((item) => ({
          ...item,
          readAt: '2026-05-07T09:02:00.000Z',
        })),
        unreadCount: 0,
      },
    });

    render(<ManagerNotificationsButton scale={scale} />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Notifications (1)' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir mail Boost soins disponible' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Voir' }));

    await waitFor(() => {
      expect(respondToManagerInboxMessage).toHaveBeenCalledWith({
        action: 'ARCHIVE',
        messageId: 'boost-mail-1',
      });
      expect(router.push).toHaveBeenCalledWith('/club/installations/infirmary');
    });
  });

  it('opens transfer negotiation emails on the transfer office with fresh negotiation data', async () => {
    const scale = createGameScale(844, 390);
    const transferInboxResponse: ManagerInboxResponse = {
      inbox: {
        items: [
          {
            actionLabel: 'Ouvrir négociation',
            body: 'Le club vendeur accepte. Passez à la négociation joueur.',
            category: 'CONTRACT',
            createdAt: '2026-05-07T12:00:00.000Z',
            fingerprint: 'transfer-negotiation:neg-1:buyer:WAITING_PLAYER',
            id: 'transfer-mail-1',
            metadata: {
              negotiationId: 'neg-1',
              playerId: 'player-1',
              source: 'TRANSFER_NEGOTIATION',
            },
            priority: 'HIGH',
            readAt: null,
            resolvedAt: null,
            source: 'Marché des transferts',
            summary: 'Accord du club vendeur.',
            title: 'Accord vendeur pour Fares Bellil',
            updatedAt: '2026-05-07T12:00:00.000Z',
          },
        ],
        playerCount: 0,
        socialCount: 0,
        unreadCount: 1,
        urgentCount: 1,
      },
    };
    jest.mocked(getManagerInbox).mockResolvedValue(transferInboxResponse);
    jest.mocked(markManagerInboxRead).mockResolvedValue({
      inbox: {
        ...transferInboxResponse.inbox,
        items: transferInboxResponse.inbox.items.map((item) => ({
          ...item,
          readAt: '2026-05-07T12:05:00.000Z',
        })),
        unreadCount: 0,
        urgentCount: 0,
      },
    });
    const invalidateSpy = jest.spyOn(QueryClient.prototype, 'invalidateQueries');

    try {
      render(<ManagerNotificationsButton scale={scale} />, { wrapper: TestProviders });

      fireEvent.press(await screen.findByRole('button', { name: 'Notifications (1)' }));
      fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir mail Accord vendeur pour Fares Bellil' }));
      fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir négociation' }));

      await waitFor(() => {
        expect(router.push).toHaveBeenCalledWith('/club/manager-office/transfers');
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['transfer-negotiations'] });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['transfer-market'] });
      });
    } finally {
      invalidateSpy.mockRestore();
    }
  });
});
