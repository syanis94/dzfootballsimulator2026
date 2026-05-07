import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  evaluateBotClubTransferOffer,
  evaluatePlayerContractOffer,
  type NegotiationPlayerProfile,
} from '../src/modules/transfers/transfer-negotiation-ai.js';

describe('transfer negotiation AI', () => {
  it('makes an ambitious high-potential player counter a weak contract offer', () => {
    const response = evaluatePlayerContractOffer({
      currentRound: 1,
      offer: {
        releaseClauseMinor: 1_400_000,
        role: 'ROTATION',
        salaryMinor: 115_000,
        signingBonusMinor: 30_000,
        years: 2,
      },
      player: playerProfile({
        age: 20,
        currentSalaryMinor: 120_000,
        marketValueMinor: 1_900_000,
        morale: 78,
        overall: 57,
        personality: 'AMBITIOUS',
        potential: 76,
      }),
    });

    assert.equal(response.decision, 'COUNTER');
    assert.equal(response.counterOffer?.role, 'IMPORTANT');
    assert.ok((response.counterOffer?.salaryMinor ?? 0) > 115_000);
    assert.ok(response.patienceDelta < 0);
  });

  it('lets a professional player accept a fair role, wage and signing bonus', () => {
    const response = evaluatePlayerContractOffer({
      currentRound: 1,
      offer: {
        releaseClauseMinor: 3_200_000,
        role: 'IMPORTANT',
        salaryMinor: 215_000,
        signingBonusMinor: 160_000,
        years: 3,
      },
      player: playerProfile({
        currentSalaryMinor: 150_000,
        marketValueMinor: 2_200_000,
        personality: 'PROFESSIONAL',
      }),
    });

    assert.equal(response.decision, 'ACCEPT');
    assert.equal(response.counterOffer, null);
    assert.ok(response.acceptanceScore >= 80);
  });

  it('makes a player walk away after repeated disrespectful rounds', () => {
    const response = evaluatePlayerContractOffer({
      currentRound: 5,
      offer: {
        releaseClauseMinor: 700_000,
        role: 'BACKUP',
        salaryMinor: 60_000,
        signingBonusMinor: 0,
        years: 1,
      },
      player: playerProfile({
        currentSalaryMinor: 150_000,
        marketValueMinor: 2_000_000,
        morale: 42,
        personality: 'STAR',
        potential: 75,
      }),
    });

    assert.equal(response.decision, 'WALK_AWAY');
    assert.equal(response.counterOffer, null);
  });

  it('makes a bot club counter a transfer fee below valuation', () => {
    const response = evaluateBotClubTransferOffer({
      currentRound: 1,
      offer: {
        cashAddonMinor: 0,
        exchangePlayer: null,
        transferFeeMinor: 1_100_000,
      },
      player: playerProfile({
        age: 24,
        marketValueMinor: 2_400_000,
        overall: 62,
        potential: 70,
      }),
      sellerClub: {
        budgetMinor: 12_000_000,
        kind: 'BOT',
        reputation: 22,
        squadStrength: 58,
      },
    });

    assert.equal(response.decision, 'COUNTER');
    assert.ok((response.counterOffer?.transferFeeMinor ?? 0) > 1_100_000);
    assert.ok(response.responseDelayHours >= 2);
  });

  it('accepts a club offer when money plus exchange covers the target value', () => {
    const response = evaluateBotClubTransferOffer({
      currentRound: 1,
      offer: {
        cashAddonMinor: 150_000,
        exchangePlayer: {
          age: 25,
          marketValueMinor: 1_300_000,
          overall: 60,
          potential: 66,
        },
        transferFeeMinor: 1_050_000,
      },
      player: playerProfile({
        marketValueMinor: 2_300_000,
        overall: 61,
        potential: 69,
      }),
      sellerClub: {
        budgetMinor: 9_000_000,
        kind: 'BOT',
        reputation: 20,
        squadStrength: 56,
      },
    });

    assert.equal(response.decision, 'ACCEPT');
    assert.equal(response.counterOffer, null);
  });
});

function playerProfile(overrides: Partial<NegotiationPlayerProfile> = {}): NegotiationPlayerProfile {
  return {
    age: 23,
    currentSalaryMinor: 140_000,
    marketValueMinor: 2_000_000,
    morale: 70,
    overall: 60,
    personality: 'PROFESSIONAL',
    potential: 68,
    ...overrides,
  };
}
