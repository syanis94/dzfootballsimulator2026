import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DIVISION_SALARY_RANGES,
  getDivisionFinanceConfig,
} from '../src/modules/gameplay/gameplay.constants.js';
import {
  bootstrapClubFinance,
  calculateClubEconomySummary,
} from '../src/modules/gameplay/finance-bootstrap-service.js';
import {
  calculateMonthlySalary,
  calculatePayroll,
} from '../src/modules/gameplay/salary-service.js';

describe('salary service', () => {
  it('keeps monthly salary inside the exact Wilaya range', () => {
    const salary = calculateMonthlySalary({
      age: 24,
      divisionLevel: 'WILAYA',
      form: 66,
      overallCurrent: 64,
      potential: 76,
    });

    assert.ok(salary >= DIVISION_SALARY_RANGES.WILAYA.minMonthlySalary);
    assert.ok(salary <= DIVISION_SALARY_RANGES.WILAYA.maxMonthlySalary!);
  });

  it('keeps monthly salary inside the exact Regional range', () => {
    const salary = calculateMonthlySalary({
      age: 26,
      divisionLevel: 'REGIONAL',
      form: 58,
      overallCurrent: 66,
      potential: 78,
    });

    assert.ok(salary >= DIVISION_SALARY_RANGES.REGIONAL.minMonthlySalary);
    assert.ok(salary <= DIVISION_SALARY_RANGES.REGIONAL.maxMonthlySalary!);
  });

  it('keeps monthly salary inside Division 3 and Division 2 ranges', () => {
    const division3 = calculateMonthlySalary({
      age: 27,
      divisionLevel: 'NATIONAL3',
      form: 60,
      overallCurrent: 72,
      potential: 80,
    });
    const division2 = calculateMonthlySalary({
      age: 30,
      divisionLevel: 'NATIONAL2',
      form: 52,
      overallCurrent: 76,
      potential: 82,
    });

    assert.ok(division3 >= DIVISION_SALARY_RANGES.DIVISION_3.minMonthlySalary);
    assert.ok(division3 <= DIVISION_SALARY_RANGES.DIVISION_3.maxMonthlySalary!);
    assert.ok(division2 >= DIVISION_SALARY_RANGES.DIVISION_2.minMonthlySalary);
    assert.ok(division2 <= DIVISION_SALARY_RANGES.DIVISION_2.maxMonthlySalary!);
  });

  it('enforces the Division 1 floor while leaving the top open', () => {
    const salary = calculateMonthlySalary({
      age: 28,
      divisionLevel: 'NATIONAL1',
      form: 70,
      overallCurrent: 84,
      potential: 90,
    });

    assert.ok(salary >= DIVISION_SALARY_RANGES.DIVISION_1.minMonthlySalary);
  });

  it('sums current player contracts into monthly payroll', () => {
    assert.equal(calculatePayroll([
      { salaryMinor: 50_000 },
      { salaryMinor: 75_000 },
      { salaryMinor: null },
    ]), 125_000);
  });
});

describe('finance bootstrap service', () => {
  it('sets starting cash to at least 120 percent of payroll while preserving larger cash', () => {
    const bootstrapped = bootstrapClubFinance({
      budgetMinor: 40_000,
      divisionLevel: 'REGIONAL',
      monthlySalaryBill: 200_000,
      players: [],
      stadiumName: 'Stade Akbou',
    });

    assert.equal(bootstrapped.budgetMinor, 240_000);
    assert.equal(bootstrapped.monthlySalaryBill, 200_000);
  });

  it('keeps existing cash when it is already above the bootstrap floor', () => {
    const bootstrapped = bootstrapClubFinance({
      budgetMinor: 1_000_000,
      divisionLevel: 'WILAYA',
      monthlySalaryBill: 100_000,
      players: [],
      stadiumName: 'Stade Communal',
    });

    assert.equal(bootstrapped.budgetMinor, 1_000_000);
  });

  it('creates coherent sponsor, stadium, maintenance, and net balance totals', () => {
    const club = bootstrapClubFinance({
      budgetMinor: 0,
      divisionLevel: 'WILAYA',
      monthlySalaryBill: 100_000,
      players: [],
      stadiumName: 'Stade Communal',
    });
    const summary = calculateClubEconomySummary(club);
    const config = getDivisionFinanceConfig('WILAYA');

    assert.equal(summary.sponsorIncomeMinor, config.sponsorMonthlyIncomeMinor);
    assert.ok(summary.stadiumIncomeMinor > 0);
    assert.equal(summary.maintenanceMinor, config.stadiumMaintenanceCostMinor);
    assert.equal(
      summary.netBalanceMinor,
      summary.monthlyIncomeMinor - summary.monthlySalaryBill - summary.maintenanceMinor,
    );
  });

  it('bootstraps ticket settings and match bonuses from the division tier', () => {
    const club = bootstrapClubFinance({
      budgetMinor: 0,
      divisionLevel: 'WILAYA',
      monthlySalaryBill: 100_000,
      players: [],
      stadiumName: 'Stade Communal',
    });

    assert.equal(club.championshipTicketPriceMinor, 150);
    assert.equal(club.wilayaCupTicketPriceMinor, 180);
    assert.equal(club.algeriaCupTicketPriceMinor, 210);
    assert.equal(club.matchWinBonusMinor, 12_000);
    assert.equal(club.matchDrawBonusMinor, 4_000);
  });
});
