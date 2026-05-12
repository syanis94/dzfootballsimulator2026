import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { FacilitiesService } from '../src/modules/facilities/facilities.service.js';
import type { FacilitiesClubRecord, FacilitiesRepository } from '../src/modules/facilities/facilities.types.js';

describe('FacilitiesService', () => {
  it('notifies the manager inbox with a direct installation link when boosts are generated', async () => {
    const now = new Date('2026-05-07T09:00:00.000Z');
    const club = clubFixture({
      boostBalances: [
        { balance: 10, lastGeneratedAt: new Date('2026-05-06T08:00:00.000Z'), pending: 0, type: 'ATTRIBUTE' },
        { balance: 10, lastGeneratedAt: now, pending: 0, type: 'CARE' },
        { balance: 10, lastGeneratedAt: now, pending: 0, type: 'FATIGUE' },
        { balance: 10, lastGeneratedAt: now, pending: 0, type: 'MORALE' },
      ],
      facilities: [
        { level: 7, type: 'TRAINING_CENTER' },
        { level: 5, type: 'INFIRMARY' },
        { level: 6, type: 'ACADEMY' },
        { level: 6, type: 'STADIUM' },
      ],
    });
    const inboxDrafts: Parameters<FacilitiesRepository['notifyBoostGenerated']>[0][] = [];
    const repository: FacilitiesRepository = {
      async claimBoostBalance() {},
      async ensureDefaultBoostBalances() {},
      async ensureDefaultFacilities() {},
      async findClubByOwnerId() {
        return club;
      },
      async incrementPendingBoosts(_clubId, updates) {
        for (const update of updates) {
          const balance = club.boostBalances.find((item) => item.type === update.type);
          if (balance) {
            balance.pending += update.amount;
            balance.lastGeneratedAt = update.generatedAt;
          }
        }
      },
      async notifyBoostGenerated(input) {
        inboxDrafts.push(input);
      },
      async upgradeFacility() {},
    };

    await new FacilitiesService(repository).getMyClubFacilities('manager-1', now);

    assert.equal(inboxDrafts.length, 1);
    assert.equal(inboxDrafts[0]?.clubId, 'club-1');
    assert.equal(inboxDrafts[0]?.actionLabel, 'Voir');
    assert.equal(inboxDrafts[0]?.fingerprint, 'facility-boost:ATTRIBUTE:2026-05-07');
    assert.equal(inboxDrafts[0]?.metadata.route, '/club/installations/training');
    assert.equal(inboxDrafts[0]?.metadata.boostType, 'ATTRIBUTE');
    assert.equal(inboxDrafts[0]?.metadata.source, 'FACILITY_BOOST');
    assert.match(inboxDrafts[0]?.summary ?? '', /Boost attribut/i);
  });
});

function clubFixture(overrides: Partial<FacilitiesClubRecord> = {}): FacilitiesClubRecord {
  return {
    boostBalances: [],
    budgetMinor: 1_000_000,
    facilities: [],
    id: 'club-1',
    name: 'Bejaia FC',
    stadiumCapacity: 1_500,
    stadiumMaintenanceCostMinor: 15_000,
    ...overrides,
  };
}
