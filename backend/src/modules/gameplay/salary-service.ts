import {
  CLUB_FINANCE_CONSTANTS,
  getDivisionSalaryRange,
  type DivisionLevelCode,
} from './gameplay.constants.js';

export type SalaryPlayerInput = {
  age: number;
  divisionLevel: DivisionLevelCode;
  form: number;
  overallCurrent: number;
  potential: number;
};

export type PayrollContract = {
  salaryMinor: number | null;
};

export function calculateMonthlySalary(input: SalaryPlayerInput): number {
  const range = getDivisionSalaryRange(input.divisionLevel);
  const base = range.medianMonthlySalary;
  const qualityBonus = base * ((input.overallCurrent - 55) * 0.008);
  const potentialBonus = base * (Math.max(0, input.potential - 70) * 0.004);
  const ageBonus = base * getAgeSalaryFactor(input.age);
  const formBonus = base * ((clamp(input.form, 0, 100) - 50) * 0.001);
  const rawSalary = base + qualityBonus + potentialBonus + ageBonus + formBonus;

  return roundToNearest(
    clamp(rawSalary, range.minMonthlySalary, range.maxMonthlySalary ?? Number.MAX_SAFE_INTEGER),
    100,
  );
}

export function calculatePayroll(contracts: PayrollContract[]): number {
  return contracts.reduce((total, contract) => total + Math.max(0, contract.salaryMinor ?? 0), 0);
}

export function shouldApplyPayrollPressure(input: {
  budgetMinor: number;
  monthlySalaryBill: number;
  payrollPressureCycles: number;
}) {
  const pressureCycles = input.budgetMinor < input.monthlySalaryBill * CLUB_FINANCE_CONSTANTS.pressureCashPayrollMultiplier
    ? input.payrollPressureCycles + 1
    : 0;

  return {
    applyMoralePressure: pressureCycles >= CLUB_FINANCE_CONSTANTS.pressureTriggerCycles,
    payrollPressureCycles: pressureCycles,
  };
}

function getAgeSalaryFactor(age: number) {
  if (age >= 23 && age <= 28) {
    return 0.05 + ((age - 23) / 5) * 0.1;
  }

  if (age >= 29 && age <= 31) {
    return -0.03;
  }

  if (age > 32) {
    return clamp(-0.08 - (age - 32) * 0.03, -0.25, -0.08);
  }

  return 0;
}

function roundToNearest(value: number, nearest: number) {
  return Math.round(value / nearest) * nearest;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
