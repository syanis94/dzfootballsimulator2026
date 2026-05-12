import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildAcceptedNegotiationFinancePlan } from '../src/modules/transfers/transfer-negotiation.repository.js';

describe('transfer negotiation finance plan', () => {
  it('records visible buyer and seller finance movements for an accepted paid transfer', () => {
    const plan = buildAcceptedNegotiationFinancePlan({
      buyerClubId: 'buyer-1',
      cashAddonMinor: 250_000,
      kind: 'TRANSFER',
      negotiationId: 'neg-1',
      playerId: 'player-1',
      playerName: 'Fares Bellil',
      seasonId: 'season-1',
      sellerClubId: 'seller-1',
      signingBonusMinor: 180_000,
      transferFeeMinor: 2_500_000,
    });

    assert.deepEqual(plan.budgetAdjustments, [
      { amountMinor: -2_750_000, clubId: 'buyer-1' },
      { amountMinor: 2_750_000, clubId: 'seller-1' },
      { amountMinor: -180_000, clubId: 'buyer-1' },
    ]);
    assert.deepEqual(plan.transactions.map((transaction) => ({
      amountMinor: transaction.amountMinor,
      clubId: transaction.clubId,
      label: transaction.label,
      type: transaction.type,
    })), [
      {
        amountMinor: -2_750_000,
        clubId: 'buyer-1',
        label: 'Achat Fares Bellil',
        type: 'TRANSFER_FEE',
      },
      {
        amountMinor: 2_750_000,
        clubId: 'seller-1',
        label: 'Vente Fares Bellil',
        type: 'TRANSFER_INCOME',
      },
      {
        amountMinor: -180_000,
        clubId: 'buyer-1',
        label: 'Prime signature Fares Bellil',
        type: 'SIGNING_BONUS',
      },
    ]);
  });

  it('records only the signing bonus for an accepted renewal', () => {
    const plan = buildAcceptedNegotiationFinancePlan({
      buyerClubId: 'club-1',
      cashAddonMinor: 0,
      kind: 'CONTRACT_RENEWAL',
      negotiationId: 'neg-2',
      playerId: 'player-2',
      playerName: 'Yanis Haddad',
      seasonId: 'season-1',
      sellerClubId: null,
      signingBonusMinor: 90_000,
      transferFeeMinor: 0,
    });

    assert.deepEqual(plan.budgetAdjustments, [
      { amountMinor: -90_000, clubId: 'club-1' },
    ]);
    assert.deepEqual(plan.transactions.map((transaction) => ({
      amountMinor: transaction.amountMinor,
      clubId: transaction.clubId,
      label: transaction.label,
      type: transaction.type,
    })), [
      {
        amountMinor: -90_000,
        clubId: 'club-1',
        label: 'Prime signature Yanis Haddad',
        type: 'SIGNING_BONUS',
      },
    ]);
  });
});
