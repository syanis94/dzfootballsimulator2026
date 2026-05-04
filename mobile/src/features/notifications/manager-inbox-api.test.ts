import { managerInboxResponseActionSchema, managerInboxResponseSchema } from './manager-inbox-api';

describe('managerInboxResponseSchema', () => {
  it('parses a database-backed manager inbox response', () => {
    const parsed = managerInboxResponseSchema.parse({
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
            summary: 'Moral bas.',
            title: 'Karim Bouali veut quitter le groupe',
            updatedAt: '2026-05-04T12:00:00.000Z',
          },
        ],
        playerCount: 1,
        socialCount: 0,
        unreadCount: 1,
        urgentCount: 1,
      },
    });

    expect(parsed.inbox.items[0].fingerprint).toBe('player-morale:p-1');
    expect(parsed.inbox.urgentCount).toBe(1);
  });

  it('accepts the player response actions used by mail choices', () => {
    expect(managerInboxResponseActionSchema.parse('PROMISE_STARTING')).toBe('PROMISE_STARTING');
    expect(managerInboxResponseActionSchema.parse('DEMAND_TRAINING')).toBe('DEMAND_TRAINING');
  });
});
