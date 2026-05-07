import { transferNegotiationsResponseSchema } from './transfers-api';

describe('transferNegotiationsResponseSchema', () => {
  it('parses negotiation timeline data for buyer and seller screens', () => {
    const parsed = transferNegotiationsResponseSchema.parse({
      negotiations: [
        {
          negotiation: {
            acceptedAt: null,
            buyerClub: {
              budgetMinor: 23_000_000,
              id: 'buyer-club',
              kind: 'HUMAN',
              name: 'Bejaia FC',
              reputation: 24,
              seasonId: 'season-1',
              squadStrength: 58,
            },
            buyerClubId: 'buyer-club',
            cashAddonMinor: 0,
            createdAt: '2026-05-06T10:00:00.000Z',
            exchangePlayer: null,
            exchangePlayerId: null,
            expiresAt: '2026-05-09T10:00:00.000Z',
            id: 'neg-1',
            kind: 'TRANSFER',
            metadata: null,
            patience: 100,
            player: {
              age: 24,
              clubId: 'seller-club',
              clubKind: 'HUMAN',
              clubName: 'RC Human',
              currentSalaryMinor: 160_000,
              displayName: 'Walid Mansouri',
              id: 'player-1',
              marketValueMinor: 2_600_000,
              morale: 72,
              overall: 64,
              personality: 'PROFESSIONAL',
              position: 'CM',
              potential: 72,
            },
            playerId: 'player-1',
            releaseClauseMinor: 4_200_000,
            responseDueAt: null,
            role: 'IMPORTANT',
            round: 1,
            salaryMinor: 240_000,
            sellerClub: {
              budgetMinor: 12_000_000,
              id: 'seller-club',
              kind: 'HUMAN',
              name: 'RC Human',
              reputation: 22,
              seasonId: 'season-1',
              squadStrength: 58,
            },
            sellerClubId: 'seller-club',
            signingBonusMinor: 180_000,
            stage: 'CLUB',
            status: 'WAITING_CLUB',
            transferFeeMinor: 2_700_000,
            updatedAt: '2026-05-06T10:00:00.000Z',
            years: 3,
          },
          timeline: [
            {
              acceptanceScore: null,
              actor: 'BUYER_MANAGER',
              cashAddonMinor: 0,
              createdAt: '2026-05-06T10:00:00.000Z',
              decision: 'OFFER',
              exchangePlayerId: null,
              id: 'offer-1',
              message: 'Offre envoyée par le manager.',
              releaseClauseMinor: 4_200_000,
              role: 'IMPORTANT',
              salaryMinor: 240_000,
              signingBonusMinor: 180_000,
              transferFeeMinor: 2_700_000,
              years: 3,
            },
          ],
        },
      ],
    });

    expect(parsed.negotiations[0].negotiation.status).toBe('WAITING_CLUB');
    expect(parsed.negotiations[0].timeline[0].actor).toBe('BUYER_MANAGER');
  });
});
