import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildCupRewardTransactions,
  buildSeasonSettlementTransactions,
  calculateFinanceOverview,
  calculateMatchFinanceTransactions,
  clampMatchBonuses,
  clampTicketSettings,
  listSponsorOffers,
} from '../src/modules/finances/finance-engine.js';

describe('finance engine', () => {
  it('offers stable sponsors without instant-rich signing bonuses', () => {
    const offers = listSponsorOffers({
      divisionLevel: 'WILAYA',
      reputation: 20,
    });

    assert.equal(offers.length, 3);
    assert.equal(offers[0].id, 'MOBILIZ');
    assert.equal(offers[1].id, 'SONATRAK');
    assert.equal(offers[2].id, 'CIVITAF');
    assert.ok(offers[0].seasonIncomeMinor < offers[2].seasonIncomeMinor);
    assert.equal(offers[2].contractType, 'WIN_BONUS');
    assert.equal(offers[2].guaranteedIncomeMinor, 0);
    assert.equal(offers[2].winBonusMinor, 100_000);
    assert.ok(offers[2].signingBonusMinor <= 15_000);
  });

  it('keeps ticket and match bonus settings inside division bounds', () => {
    assert.deepEqual(
      clampTicketSettings({
        algeriaCupTicketPriceMinor: 2_000,
        championshipTicketPriceMinor: 20,
        divisionLevel: 'WILAYA',
        wilayaCupTicketPriceMinor: 800,
      }),
      {
        algeriaCupTicketPriceMinor: 450,
        championshipTicketPriceMinor: 80,
        wilayaCupTicketPriceMinor: 300,
      },
    );

    assert.deepEqual(
      clampMatchBonuses({
        divisionLevel: 'WILAYA',
        drawBonusMinor: 50_000,
        winBonusMinor: 200_000,
      }),
      {
        drawBonusMinor: 10_000,
        winBonusMinor: 30_000,
      },
    );
  });

  it('projects accounting without paying salaries until season settlement', () => {
    const overview = calculateFinanceOverview({
      budgetMinor: 500_000,
      ledger: [
        { amountMinor: 40_000, type: 'SPONSOR' },
        { amountMinor: -12_000, type: 'MATCH_BONUS' },
      ],
      maintenanceMinor: 15_000,
      projectedBaseRevenueMinor: 20_000,
      projectedSponsorIncomeMinor: 35_000,
      projectedStadiumIncomeMinor: 52_500,
      seasonSalaryDueMinor: 300_000,
    });

    assert.equal(overview.projectedRevenueMinor, 107_500);
    assert.equal(overview.projectedExpenseBeforeSalaryMinor, 15_000);
    assert.equal(overview.projectedNetBeforeSalaryMinor, 92_500);
    assert.equal(overview.projectedNetAfterSeasonSalaryMinor, -207_500);
    assert.equal(overview.ledgerRevenueMinor, 40_000);
    assert.equal(overview.ledgerExpenseMinor, 12_000);
    assert.equal(overview.ledgerNetMinor, 28_000);
  });

  it('creates matchday ticket revenue and controlled bonuses', () => {
    const transactions = calculateMatchFinanceTransactions({
      awayClubId: 'away',
      competition: 'CHAMPIONSHIP',
      homeClubId: 'home',
      score: { away: 0, home: 2 },
      settingsByClub: {
        away: {
          algeriaCupTicketPriceMinor: 250,
          avgAttendanceRate: 0.4,
          capacity: 1_500,
          championshipTicketPriceMinor: 150,
          concessionRate: 0.08,
          drawBonusMinor: 4_000,
          wilayaCupTicketPriceMinor: 200,
          winBonusMinor: 12_000,
        },
        home: {
          algeriaCupTicketPriceMinor: 250,
          avgAttendanceRate: 0.4,
          capacity: 1_500,
          championshipTicketPriceMinor: 150,
          concessionRate: 0.08,
          drawBonusMinor: 4_000,
          wilayaCupTicketPriceMinor: 200,
          winBonusMinor: 12_000,
        },
      },
    });

    assert.deepEqual(transactions, [
      {
        amountMinor: 97_200,
        clubId: 'home',
        label: 'Billetterie championnat',
        type: 'TICKET_REVENUE',
      },
      {
        amountMinor: -12_000,
        clubId: 'home',
        label: 'Prime de victoire',
        type: 'MATCH_BONUS',
      },
    ]);
  });

  it('adds the Civitaf sponsor performance bonus only for victories', () => {
    const transactions = calculateMatchFinanceTransactions({
      awayClubId: 'away',
      competition: 'CHAMPIONSHIP',
      homeClubId: 'home',
      score: { away: 0, home: 1 },
      settingsByClub: {
        away: {
          algeriaCupTicketPriceMinor: 250,
          avgAttendanceRate: 0.4,
          capacity: 1_500,
          championshipTicketPriceMinor: 150,
          concessionRate: 0.08,
          drawBonusMinor: 4_000,
          sponsorPerformanceWinBonusMinor: 100_000,
          wilayaCupTicketPriceMinor: 200,
          winBonusMinor: 12_000,
        },
        home: {
          algeriaCupTicketPriceMinor: 250,
          avgAttendanceRate: 0.4,
          capacity: 1_500,
          championshipTicketPriceMinor: 150,
          concessionRate: 0.08,
          drawBonusMinor: 4_000,
          sponsorPerformanceWinBonusMinor: 100_000,
          wilayaCupTicketPriceMinor: 200,
          winBonusMinor: 12_000,
        },
      },
    });

    assert.deepEqual(transactions.slice(1), [
      {
        amountMinor: -12_000,
        clubId: 'home',
        label: 'Prime de victoire',
        type: 'MATCH_BONUS',
      },
      {
        amountMinor: 100_000,
        clubId: 'home',
        label: 'Bonus victoire Civitaf',
        type: 'SPONSOR',
      },
    ]);
  });

  it('settles salaries once per season and rewards standings without runaway cash', () => {
    const transactions = buildSeasonSettlementTransactions({
      clubId: 'club-1',
      divisionLevel: 'WILAYA',
      movement: 'PROMOTED',
      position: 1,
      seasonSalaryDueMinor: 950_000,
    });
    const totalRevenue = transactions
      .filter((transaction) => transaction.amountMinor > 0)
      .reduce((sum, transaction) => sum + transaction.amountMinor, 0);

    assert.deepEqual(transactions, [
      {
        amountMinor: -950_000,
        clubId: 'club-1',
        label: 'Salaires fin de saison',
        type: 'SEASON_SALARY',
      },
      {
        amountMinor: 320_000,
        clubId: 'club-1',
        label: 'Prime classement 1er',
        type: 'SEASON_REWARD',
      },
      {
        amountMinor: 240_000,
        clubId: 'club-1',
        label: 'Prime accession',
        type: 'PROMOTION_REWARD',
      },
    ]);
    assert.ok(totalRevenue < 950_000);
  });

  it('settles fixed sponsor income and stadium maintenance at season end', () => {
    const transactions = buildSeasonSettlementTransactions({
      clubId: 'club-1',
      divisionLevel: 'REGIONAL',
      movement: 'STAYED',
      position: 5,
      seasonBaseRevenueMinor: 45_000,
      seasonSalaryDueMinor: 1_400_000,
      seasonSponsorIncomeMinor: 90_000,
      stadiumMaintenanceDueMinor: 35_000,
    });

    assert.deepEqual(transactions, [
      {
        amountMinor: 45_000,
        clubId: 'club-1',
        label: 'Revenu fixe saison',
        type: 'FIXED_REVENUE',
      },
      {
        amountMinor: 90_000,
        clubId: 'club-1',
        label: 'Revenu sponsor saison',
        type: 'SPONSOR',
      },
      {
        amountMinor: -35_000,
        clubId: 'club-1',
        label: 'Entretien stade saison',
        type: 'STADIUM_MAINTENANCE',
      },
      {
        amountMinor: -1_400_000,
        clubId: 'club-1',
        label: 'Salaires fin de saison',
        type: 'SEASON_SALARY',
      },
    ]);
  });

  it('defines cup rewards for Wilaya and Algeria cups before cup modules exist', () => {
    assert.deepEqual(
      buildCupRewardTransactions({
        clubId: 'club-1',
        competition: 'ALGERIA_CUP',
        result: 'RUNNER_UP',
      }),
      [
        {
          amountMinor: 1_800_000,
          clubId: 'club-1',
          label: 'Finaliste Coupe d’Algérie',
          type: 'CUP_REWARD',
        },
      ],
    );
  });
});
