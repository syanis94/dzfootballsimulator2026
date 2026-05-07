import {
  buildFriendlyChallengeMessage,
  buildChallengeScheduledAt,
  ensureFutureChallengeScheduledAt,
  sortFriendMessagesForDisplay,
} from './friend-chat-screen';

describe('friend chat helpers', () => {
  it('orders messages chronologically from oldest to newest', () => {
    const messages = sortFriendMessagesForDisplay([
      {
        content: '3',
        createdAt: '2026-05-05T10:02:00.000Z',
        id: 'message-3',
        receiverId: 'user-1',
        senderId: 'user-2',
      },
      {
        content: '1',
        createdAt: '2026-05-05T10:00:00.000Z',
        id: 'message-1',
        receiverId: 'user-1',
        senderId: 'user-2',
      },
      {
        content: '2',
        createdAt: '2026-05-05T10:01:00.000Z',
        id: 'message-2',
        receiverId: 'user-1',
        senderId: 'user-2',
      },
    ]);

    expect(messages.map((message) => message.content)).toEqual(['1', '2', '3']);
  });

  it('combines the selected challenge date with the selected challenge time', () => {
    const scheduledAt = buildChallengeScheduledAt(
      new Date(2026, 4, 12),
      new Date(2026, 4, 5, 20, 30),
    );

    expect(scheduledAt.getFullYear()).toBe(2026);
    expect(scheduledAt.getMonth()).toBe(4);
    expect(scheduledAt.getDate()).toBe(12);
    expect(scheduledAt.getHours()).toBe(20);
    expect(scheduledAt.getMinutes()).toBe(30);
  });

  it('moves a same-day past challenge time to the next day before sending it', () => {
    const scheduledAt = ensureFutureChallengeScheduledAt(
      new Date(2026, 4, 5),
      new Date(2026, 4, 5, 10, 30),
      new Date(2026, 4, 5, 12, 0),
    );

    expect(scheduledAt.getFullYear()).toBe(2026);
    expect(scheduledAt.getMonth()).toBe(4);
    expect(scheduledAt.getDate()).toBe(6);
    expect(scheduledAt.getHours()).toBe(10);
    expect(scheduledAt.getMinutes()).toBe(30);
  });

  it('builds the chat card text for a friendly match request', () => {
    const body = buildFriendlyChallengeMessage({
      challengeId: 'challenge-1',
      scheduledAt: new Date(2026, 4, 12, 20, 30),
      venueLabel: 'Domicile',
    });

    expect(body).toContain('Demande match amical');
    expect(body).toContain('12/05/2026');
    expect(body).toContain('20h30');
    expect(body).not.toContain('08:30');
    expect(body).toContain('Domicile');
    expect(body).toContain('[challenge:challenge-1]');
  });
});
