import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { AppError } from '../src/http/app-error.js';
import type { FinanceTransactionDraft } from '../src/modules/finances/finance-engine.js';
import { FinanceService } from '../src/modules/finances/finance.service.js';
import type {
  FinanceClubRecord,
  FinanceRepository,
} from '../src/modules/finances/finance.types.js';

describe('FinanceService', () => {
  it('returns a manager finance office with sponsor choices and season salary due', async () => {
    const repository = createMemoryFinanceRepository();
    const service = new FinanceService(repository);

    const office = await service.getMyClubFinance('manager-1');

    assert.equal(office.club.id, 'club-1');
    assert.equal(office.accounting.seasonSalaryDueMinor, 950_000);
    assert.equal(office.sponsors.availableOffers.length, 3);
    assert.equal(office.ticketSettings.championshipTicketPriceMinor, 150);
    assert.deepEqual(office.activeCupTicket, {
      key: 'wilayaCupTicketPriceMinor',
      label: 'Coupe Wilaya',
      priceMinor: 180,
    });
    assert.equal(office.matchBonuses.winBonusMinor, 12_000);
  });

  it('returns the active cup ticket setting for national divisions', async () => {
    const repository = createMemoryFinanceRepository({
      algeriaCupTicketPriceMinor: 700,
      divisionLevel: 'D1',
      wilayaCupTicketPriceMinor: 420,
    });
    const service = new FinanceService(repository);

    const office = await service.getMyClubFinance('manager-1');

    assert.deepEqual(office.activeCupTicket, {
      key: 'algeriaCupTicketPriceMinor',
      label: 'Coupe d’Algérie',
      priceMinor: 700,
    });
  });

  it('settles stadium maintenance once when the Algeria calendar reaches the 15th', async () => {
    const repository = createMemoryFinanceRepository({
      budgetMinor: 500_000,
      stadiumMaintenanceCostMinor: 15_000,
    });
    const service = new FinanceService(repository);

    await service.getMyClubFinance('manager-1', new Date('2026-05-14T22:30:00.000Z'));
    assert.equal(repository.club.budgetMinor, 500_000);
    assert.deepEqual(repository.transactions, []);

    await service.getMyClubFinance('manager-1', new Date('2026-05-14T23:05:00.000Z'));
    await service.getMyClubFinance('manager-1', new Date('2026-05-15T09:00:00.000Z'));

    assert.equal(repository.club.budgetMinor, 485_000);
    assert.deepEqual(repository.transactions, [
      {
        amountMinor: -15_000,
        clubId: 'club-1',
        label: 'Maintenance stade 2026-05',
        metadata: {
          periodKey: '2026-05',
        },
        type: 'STADIUM_MAINTENANCE',
      },
    ]);
  });

  it('selects an available sponsor and credits only its controlled signing bonus', async () => {
    const repository = createMemoryFinanceRepository();
    const service = new FinanceService(repository);

    const office = await service.chooseSponsor('manager-1', {
      sponsorId: 'PROMOTION_CHASER',
    });

    assert.equal(repository.club.sponsorTier, 'PROMOTION_CHASER');
    assert.equal(repository.club.sponsorMonthlyIncomeMinor, 41_000);
    assert.ok(repository.club.sponsorExpiresAt);
    assert.equal(repository.club.budgetMinor, 504_000);
    assert.deepEqual(repository.transactions, [
      {
        amountMinor: 4_000,
        clubId: 'club-1',
        label: 'Prime signature Sponsor ambitieux',
        type: 'SPONSOR',
      },
    ]);
    assert.equal(office.sponsors.current?.id, 'PROMOTION_CHASER');
  });

  it('does not pay another signing bonus when the current sponsor is selected again', async () => {
    const repository = createMemoryFinanceRepository({
      sponsorMonthlyIncomeMinor: 35_000,
      sponsorTier: 'LOCAL_COMMUNITY',
    });
    const service = new FinanceService(repository);

    await service.chooseSponsor('manager-1', {
      sponsorId: 'LOCAL_COMMUNITY',
    });

    assert.equal(repository.club.budgetMinor, 500_000);
    assert.deepEqual(repository.transactions, []);
  });

  it('rejects sponsor changes while a contract is active', async () => {
    const repository = createMemoryFinanceRepository({
      sponsorExpiresAt: new Date('2027-05-02T00:00:00.000Z'),
      sponsorMonthlyIncomeMinor: 35_000,
      sponsorTier: 'LOCAL_COMMUNITY',
    });
    const service = new FinanceService(repository);

    await assert.rejects(
      () => service.chooseSponsor(
        'manager-1',
        { sponsorId: 'PROMOTION_CHASER' },
        new Date('2026-05-02T00:00:00.000Z'),
      ),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.code, 'SPONSOR_CONTRACT_ACTIVE');
        return true;
      },
    );
  });

  it('rejects sponsors above the club reputation', async () => {
    const repository = createMemoryFinanceRepository({
      reputation: 5,
    });
    const service = new FinanceService(repository);

    await assert.rejects(
      () => service.chooseSponsor('manager-1', { sponsorId: 'PROMOTION_CHASER' }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.code, 'SPONSOR_NOT_AVAILABLE');
        return true;
      },
    );
  });

  it('updates ticket settings and match bonuses through server bounds', async () => {
    const repository = createMemoryFinanceRepository();
    const service = new FinanceService(repository);

    await service.updateTicketSettings('manager-1', {
      algeriaCupTicketPriceMinor: 2_000,
      championshipTicketPriceMinor: 20,
      wilayaCupTicketPriceMinor: 800,
    });
    await service.updateMatchBonuses('manager-1', {
      drawBonusMinor: 99_000,
      winBonusMinor: 99_000,
    });

    assert.equal(repository.club.championshipTicketPriceMinor, 80);
    assert.equal(repository.club.wilayaCupTicketPriceMinor, 300);
    assert.equal(repository.club.algeriaCupTicketPriceMinor, 450);
    assert.equal(repository.club.matchWinBonusMinor, 30_000);
    assert.equal(repository.club.matchDrawBonusMinor, 10_000);
  });
});

function createMemoryFinanceRepository(overrides: Partial<FinanceClubRecord> = {}) {
  const transactions: Array<FinanceTransactionDraft & { metadata?: Record<string, unknown> }> = [];
  const club: FinanceClubRecord = {
    algeriaCupTicketPriceMinor: 0,
    budgetMinor: 500_000,
    championshipTicketPriceMinor: 0,
    divisionLevel: 'WILAYA',
    id: 'club-1',
    lastSalarySettlementSeasonId: null,
    matchDrawBonusMinor: 0,
    matchWinBonusMinor: 0,
    monthlyRevenueBase: 20_000,
    monthlySalaryBill: 950_000,
    name: 'Union Bejaia',
    reputation: 20,
    sponsorExpiresAt: null,
    sponsorMonthlyIncomeMinor: 35_000,
    sponsorTier: 'LOCAL_COMMUNITY',
    stadiumAvgAttendanceRate: 0.35,
    stadiumCapacity: 1_500,
    stadiumConcessionRate: 0.08,
    stadiumMaintenanceCostMinor: 15_000,
    stadiumTicketPriceMinor: 150,
    wilayaCupTicketPriceMinor: 0,
    ...overrides,
  };
  const repository: FinanceRepository & {
    club: FinanceClubRecord;
    transactions: typeof transactions;
  } = {
    club,
    transactions,
    async findClubFinanceByOwnerId(userId) {
      assert.equal(userId, 'manager-1');
      return club;
    },
    async listRecentTransactions(clubId) {
      assert.equal(clubId, club.id);
      return transactions.map((transaction, index) => ({
        ...transaction,
        createdAt: new Date(`2026-05-${String(index + 1).padStart(2, '0')}T10:00:00.000Z`),
        id: `tx-${index + 1}`,
      }));
    },
    async recordTransaction(input) {
      transactions.push(input);
      club.budgetMinor += input.amountMinor;
    },
    async settleMonthlyMaintenance(input) {
      if (transactions.some((transaction) => transaction.type === input.type && transaction.label === input.label)) {
        return false;
      }
      transactions.push(input);
      club.budgetMinor += input.amountMinor;
      return true;
    },
    async updateMatchBonuses(_clubId, input) {
      club.matchDrawBonusMinor = input.drawBonusMinor;
      club.matchWinBonusMinor = input.winBonusMinor;
    },
    async updateSponsor(_clubId, input) {
      club.sponsorExpiresAt = input.sponsorExpiresAt;
      club.sponsorMonthlyIncomeMinor = input.sponsorMonthlyIncomeMinor;
      club.sponsorTier = input.sponsorTier;
    },
    async updateTicketSettings(_clubId, input) {
      club.algeriaCupTicketPriceMinor = input.algeriaCupTicketPriceMinor;
      club.championshipTicketPriceMinor = input.championshipTicketPriceMinor;
      club.wilayaCupTicketPriceMinor = input.wilayaCupTicketPriceMinor;
    },
  };

  return repository;
}
