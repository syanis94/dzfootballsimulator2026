import {
  getDivisionFinanceConfig,
  resolveSalaryDivisionTier,
  type DivisionLevelCode,
  type SalaryDivisionTier,
} from '../gameplay/gameplay.constants.js';

export type CompetitionFinanceType = 'ALGERIA_CUP' | 'CHAMPIONSHIP' | 'REGIONAL_CUP' | 'SECTOR_CUP' | 'WILAYA_CUP';
export type CupRewardResult = 'RUNNER_UP' | 'SEMI_FINALIST' | 'WINNER';
export type FinanceMovement = 'PROMOTED' | 'RELEGATED' | 'STAYED';
export type FinanceTransactionType =
  | 'FIXED_REVENUE'
  | 'CUP_REWARD'
  | 'FACILITY_UPGRADE'
  | 'MATCH_BONUS'
  | 'STADIUM_MAINTENANCE'
  | 'PROMOTION_REWARD'
  | 'SEASON_REWARD'
  | 'SEASON_SALARY'
  | 'SIGNING_BONUS'
  | 'SPONSOR'
  | 'TICKET_REVENUE'
  | 'TRANSFER_FEE'
  | 'TRANSFER_INCOME';

export type FinanceTransactionDraft = {
  amountMinor: number;
  clubId: string;
  label: string;
  type: FinanceTransactionType;
};

export type SponsorOffer = {
  contractType: 'SEASON' | 'WEEKLY' | 'WIN_BONUS';
  description: string;
  expectedWins?: number;
  guaranteedIncomeMinor: number;
  id: string;
  name: string;
  payoutLabel: string;
  reputationRequired: number;
  recurringIncomeMinor: number;
  riskLabel: string;
  seasonIncomeMinor: number;
  signingBonusMinor: number;
  tier: string;
  winBonusMinor: number;
};

export type TicketSettings = {
  algeriaCupTicketPriceMinor: number;
  championshipTicketPriceMinor: number;
  wilayaCupTicketPriceMinor: number;
};

export type MatchBonusSettings = {
  drawBonusMinor: number;
  winBonusMinor: number;
};

export type MatchFinanceClubSettings = TicketSettings & MatchBonusSettings & {
  avgAttendanceRate: number;
  capacity: number;
  concessionRate: number;
  sponsorPerformanceWinBonusMinor?: number;
  sponsorTier?: string | null;
};

export type FinanceGuidance = {
  matchBonusBounds: {
    draw: FinanceMinorRange;
    win: FinanceMinorRange;
  };
  rewards: {
    algeriaCupWinnerMinor: number;
    championMinor: number;
    promotionMinor: number;
    runnerUpMinor: number;
    thirdPlaceMinor: number;
    wilayaCupWinnerMinor: number;
  };
  ticketBounds: {
    algeriaCup: FinanceMinorRange;
    championship: FinanceMinorRange;
    wilayaCup: FinanceMinorRange;
  };
  transferPlan: {
    averageTargetPlayerValueMinor: number;
    maxSuggestedSignings: number;
    safeTransferBudgetMinor: number;
    safetyReserveMinor: number;
  };
};

type FinanceMinorRange = {
  maxMinor: number;
  minMinor: number;
  recommendedMinor: number;
};

export const FINANCE_CONSTANTS = {
  cupRewards: {
    ALGERIA_CUP: {
      RUNNER_UP: 1_800_000,
      SEMI_FINALIST: 900_000,
      WINNER: 3_000_000,
    },
    REGIONAL_CUP: {
      RUNNER_UP: 220_000,
      SEMI_FINALIST: 110_000,
      WINNER: 420_000,
    },
    SECTOR_CUP: {
      RUNNER_UP: 360_000,
      SEMI_FINALIST: 180_000,
      WINNER: 650_000,
    },
    WILAYA_CUP: {
      RUNNER_UP: 120_000,
      SEMI_FINALIST: 60_000,
      WINNER: 220_000,
    },
  },
  matchBonusBounds: {
    DIVISION_1: { drawMax: 90_000, winMax: 260_000 },
    DIVISION_2: { drawMax: 60_000, winMax: 160_000 },
    DIVISION_3: { drawMax: 35_000, winMax: 90_000 },
    REGIONAL: { drawMax: 18_000, winMax: 50_000 },
    WILAYA: { drawMax: 10_000, winMax: 30_000 },
  },
  promotionRewards: {
    DIVISION_1: 0,
    DIVISION_2: 1_500_000,
    DIVISION_3: 900_000,
    REGIONAL: 520_000,
    WILAYA: 240_000,
  },
  rankRewards: {
    DIVISION_1: [5_000_000, 3_200_000, 2_000_000],
    DIVISION_2: [2_800_000, 1_700_000, 1_100_000],
    DIVISION_3: [1_400_000, 850_000, 550_000],
    REGIONAL: [650_000, 380_000, 240_000],
    WILAYA: [320_000, 190_000, 110_000],
  },
  sponsorProfiles: [
    {
      contractType: 'SEASON',
      description: 'Contrat simple et sécurisé pour tenir les salaires sans rendre le club riche trop vite.',
      guaranteedMultiplier: 14,
      id: 'MOBILIZ',
      name: 'Mobiliz',
      payoutLabel: 'Contrat saison',
      reputationRequired: 0,
      riskLabel: 'Stable',
      signingMultiplier: 0.04,
      tier: 'SEASON',
    },
    {
      contractType: 'WEEKLY',
      description: 'Versement régulier, meilleur équilibre pour payer les charges et garder une réserve.',
      guaranteedMultiplier: 16,
      id: 'SONATRAK',
      name: 'Sonatrak',
      payoutLabel: 'Versement régulier',
      periodsPerSeason: 26,
      reputationRequired: 10,
      riskLabel: 'Régulier',
      signingMultiplier: 0.03,
      tier: 'STABLE',
    },
    {
      contractType: 'WIN_BONUS',
      description: 'Aucune grosse garantie : le club est récompensé quand il gagne.',
      expectedWins: 6,
      id: 'CIVITAF',
      name: 'Civitaf',
      payoutLabel: 'Prime par victoire',
      reputationRequired: 18,
      riskLabel: 'Performance',
      signingMultiplier: 0.015,
      tier: 'PERFORMANCE',
      winBonusMultiplier: 2.85,
    },
  ],
  ticketBounds: {
    DIVISION_1: { algeriaCupMax: 1_400, algeriaCupMin: 500, championshipMax: 1_000, championshipMin: 350, wilayaCupMax: 900, wilayaCupMin: 300 },
    DIVISION_2: { algeriaCupMax: 950, algeriaCupMin: 350, championshipMax: 700, championshipMin: 250, wilayaCupMax: 650, wilayaCupMin: 220 },
    DIVISION_3: { algeriaCupMax: 700, algeriaCupMin: 220, championshipMax: 500, championshipMin: 160, wilayaCupMax: 450, wilayaCupMin: 140 },
    REGIONAL: { algeriaCupMax: 550, algeriaCupMin: 140, championshipMax: 360, championshipMin: 100, wilayaCupMax: 380, wilayaCupMin: 100 },
    WILAYA: { algeriaCupMax: 450, algeriaCupMin: 120, championshipMax: 250, championshipMin: 80, wilayaCupMax: 300, wilayaCupMin: 100 },
  },
} as const;

export function listSponsorOffers(input: {
  divisionLevel: DivisionLevelCode;
  reputation: number;
}): SponsorOffer[] {
  const config = getDivisionFinanceConfig(input.divisionLevel);

  return FINANCE_CONSTANTS.sponsorProfiles.map((profile) => {
    const guaranteedIncomeMinor = profile.contractType === 'WIN_BONUS'
      ? 0
      : roundToNearest(config.sponsorMonthlyIncomeMinor * profile.guaranteedMultiplier, 10_000);
    const winBonusMinor = profile.contractType === 'WIN_BONUS'
      ? roundToNearest(config.sponsorMonthlyIncomeMinor * profile.winBonusMultiplier, 10_000)
      : 0;
    const expectedWins = profile.contractType === 'WIN_BONUS' ? profile.expectedWins : undefined;
    const recurringIncomeMinor = profile.contractType === 'WEEKLY'
      ? roundToNearest(guaranteedIncomeMinor / profile.periodsPerSeason, 1_000)
      : 0;
    const seasonIncomeMinor = profile.contractType === 'WIN_BONUS'
      ? winBonusMinor * (expectedWins ?? 0)
      : guaranteedIncomeMinor;
    const signingBonusMinor = roundToNearest(seasonIncomeMinor * profile.signingMultiplier, 1_000);

    return {
      contractType: profile.contractType,
      description: profile.description,
      expectedWins,
      guaranteedIncomeMinor,
      id: profile.id,
      name: profile.name,
      payoutLabel: profile.payoutLabel,
      reputationRequired: profile.reputationRequired,
      recurringIncomeMinor,
      riskLabel: profile.riskLabel,
      seasonIncomeMinor,
      signingBonusMinor,
      tier: profile.tier,
      winBonusMinor,
    };
  }).filter((offer) => input.reputation >= offer.reputationRequired);
}

export function buildFinanceGuidance(input: {
  accounting: {
    budgetMinor: number;
    maintenanceMinor: number;
    projectedNetAfterSeasonSalaryMinor: number;
    seasonSalaryDueMinor: number;
  };
  divisionLevel: DivisionLevelCode;
  matchBonuses: MatchBonusSettings;
  ticketSettings: TicketSettings;
}): FinanceGuidance {
  const ticketBounds = getTicketBounds(input.divisionLevel);
  const tier = resolveSalaryDivisionTier(input.divisionLevel);
  const bonusBounds = FINANCE_CONSTANTS.matchBonusBounds[tier];
  const safetyReserveMinor = calculateSafetyReserve(input.accounting);
  const safeTransferBudgetMinor = calculateSafeTransferBudget({
    budgetMinor: input.accounting.budgetMinor,
    safetyReserveMinor,
  });
  const maxSuggestedSignings = 5;

  return {
    matchBonusBounds: {
      draw: {
        maxMinor: bonusBounds.drawMax,
        minMinor: 0,
        recommendedMinor: clampRound(input.matchBonuses.drawBonusMinor, 0, bonusBounds.drawMax),
      },
      win: {
        maxMinor: bonusBounds.winMax,
        minMinor: 0,
        recommendedMinor: clampRound(input.matchBonuses.winBonusMinor, 0, bonusBounds.winMax),
      },
    },
    rewards: {
      algeriaCupWinnerMinor: FINANCE_CONSTANTS.cupRewards.ALGERIA_CUP.WINNER,
      championMinor: FINANCE_CONSTANTS.rankRewards[tier][0] ?? 0,
      promotionMinor: FINANCE_CONSTANTS.promotionRewards[tier],
      runnerUpMinor: FINANCE_CONSTANTS.rankRewards[tier][1] ?? 0,
      thirdPlaceMinor: FINANCE_CONSTANTS.rankRewards[tier][2] ?? 0,
      wilayaCupWinnerMinor: FINANCE_CONSTANTS.cupRewards.WILAYA_CUP.WINNER,
    },
    ticketBounds: {
      algeriaCup: {
        maxMinor: ticketBounds.algeriaCupMax,
        minMinor: ticketBounds.algeriaCupMin,
        recommendedMinor: clampRound(input.ticketSettings.algeriaCupTicketPriceMinor, ticketBounds.algeriaCupMin, ticketBounds.algeriaCupMax),
      },
      championship: {
        maxMinor: ticketBounds.championshipMax,
        minMinor: ticketBounds.championshipMin,
        recommendedMinor: clampRound(input.ticketSettings.championshipTicketPriceMinor, ticketBounds.championshipMin, ticketBounds.championshipMax),
      },
      wilayaCup: {
        maxMinor: ticketBounds.wilayaCupMax,
        minMinor: ticketBounds.wilayaCupMin,
        recommendedMinor: clampRound(input.ticketSettings.wilayaCupTicketPriceMinor, ticketBounds.wilayaCupMin, ticketBounds.wilayaCupMax),
      },
    },
    transferPlan: {
      averageTargetPlayerValueMinor: maxSuggestedSignings > 0
        ? roundToNearest(safeTransferBudgetMinor / maxSuggestedSignings, 10_000)
        : 0,
      maxSuggestedSignings,
      safeTransferBudgetMinor,
      safetyReserveMinor,
    },
  };
}

export function getSponsorPerformanceWinBonusMinor(input: {
  divisionLevel: DivisionLevelCode;
  sponsorTier: string | null | undefined;
}) {
  if (!input.sponsorTier) {
    return 0;
  }

  const offer = listSponsorOffers({
    divisionLevel: input.divisionLevel,
    reputation: Number.MAX_SAFE_INTEGER,
  }).find((candidate) => candidate.id === input.sponsorTier);

  return offer?.contractType === 'WIN_BONUS' ? offer.winBonusMinor : 0;
}

export function clampTicketSettings(input: TicketSettings & { divisionLevel: DivisionLevelCode }): TicketSettings {
  const bounds = getTicketBounds(input.divisionLevel);

  return {
    algeriaCupTicketPriceMinor: clampRound(input.algeriaCupTicketPriceMinor, bounds.algeriaCupMin, bounds.algeriaCupMax),
    championshipTicketPriceMinor: clampRound(input.championshipTicketPriceMinor, bounds.championshipMin, bounds.championshipMax),
    wilayaCupTicketPriceMinor: clampRound(input.wilayaCupTicketPriceMinor, bounds.wilayaCupMin, bounds.wilayaCupMax),
  };
}

export function clampMatchBonuses(input: MatchBonusSettings & { divisionLevel: DivisionLevelCode }): MatchBonusSettings {
  const bounds = FINANCE_CONSTANTS.matchBonusBounds[resolveSalaryDivisionTier(input.divisionLevel)];

  return {
    drawBonusMinor: clampRound(input.drawBonusMinor, 0, bounds.drawMax),
    winBonusMinor: clampRound(input.winBonusMinor, 0, bounds.winMax),
  };
}

export function calculateFinanceOverview(input: {
  budgetMinor: number;
  ledger: Array<{ amountMinor: number; type: string }>;
  maintenanceMinor: number;
  projectedBaseRevenueMinor: number;
  projectedSponsorIncomeMinor: number;
  projectedStadiumIncomeMinor: number;
  seasonSalaryDueMinor: number;
}) {
  const projectedRevenueMinor =
    input.projectedBaseRevenueMinor + input.projectedSponsorIncomeMinor + input.projectedStadiumIncomeMinor;
  const projectedExpenseBeforeSalaryMinor = input.maintenanceMinor;
  const projectedNetBeforeSalaryMinor = projectedRevenueMinor - projectedExpenseBeforeSalaryMinor;
  const ledgerRevenueMinor = input.ledger
    .filter((transaction) => transaction.amountMinor > 0)
    .reduce((sum, transaction) => sum + transaction.amountMinor, 0);
  const ledgerExpenseMinor = input.ledger
    .filter((transaction) => transaction.amountMinor < 0)
    .reduce((sum, transaction) => sum + Math.abs(transaction.amountMinor), 0);

  return {
    budgetMinor: input.budgetMinor,
    ledgerExpenseMinor,
    ledgerNetMinor: ledgerRevenueMinor - ledgerExpenseMinor,
    ledgerRevenueMinor,
    maintenanceMinor: input.maintenanceMinor,
    projectedBaseRevenueMinor: input.projectedBaseRevenueMinor,
    projectedExpenseBeforeSalaryMinor,
    projectedNetAfterSeasonSalaryMinor: projectedNetBeforeSalaryMinor - input.seasonSalaryDueMinor,
    projectedNetBeforeSalaryMinor,
    projectedRevenueMinor,
    projectedSponsorIncomeMinor: input.projectedSponsorIncomeMinor,
    projectedStadiumIncomeMinor: input.projectedStadiumIncomeMinor,
    seasonSalaryDueMinor: input.seasonSalaryDueMinor,
  };
}

export function calculateMatchFinanceTransactions(input: {
  awayClubId: string;
  competition: CompetitionFinanceType;
  homeClubId: string;
  score: { away: number; home: number };
  settingsByClub: Record<string, MatchFinanceClubSettings>;
}): FinanceTransactionDraft[] {
  const homeSettings = input.settingsByClub[input.homeClubId];
  const transactions: FinanceTransactionDraft[] = [];

  if (homeSettings) {
    transactions.push({
      amountMinor: calculateTicketIncome(homeSettings, input.competition),
      clubId: input.homeClubId,
      label: getTicketRevenueLabel(input.competition),
      type: 'TICKET_REVENUE',
    });
  }

  transactions.push(...buildMatchBonusTransactions(input));
  transactions.push(...buildSponsorPerformanceTransactions(input));
  return transactions.filter((transaction) => transaction.amountMinor !== 0);
}

export function buildSeasonSettlementTransactions(input: {
  clubId: string;
  divisionLevel: DivisionLevelCode;
  seasonBaseRevenueMinor?: number;
  movement: FinanceMovement;
  position: number;
  seasonSalaryDueMinor: number;
  seasonSponsorIncomeMinor?: number;
  stadiumMaintenanceDueMinor?: number;
}): FinanceTransactionDraft[] {
  const tier = resolveSalaryDivisionTier(input.divisionLevel);
  const transactions: FinanceTransactionDraft[] = [];

  if ((input.seasonBaseRevenueMinor ?? 0) > 0) {
    transactions.push({
      amountMinor: input.seasonBaseRevenueMinor ?? 0,
      clubId: input.clubId,
      label: 'Revenu fixe saison',
      type: 'FIXED_REVENUE',
    });
  }

  if ((input.seasonSponsorIncomeMinor ?? 0) > 0) {
    transactions.push({
      amountMinor: input.seasonSponsorIncomeMinor ?? 0,
      clubId: input.clubId,
      label: 'Revenu sponsor saison',
      type: 'SPONSOR',
    });
  }

  if ((input.stadiumMaintenanceDueMinor ?? 0) > 0) {
    transactions.push({
      amountMinor: -(input.stadiumMaintenanceDueMinor ?? 0),
      clubId: input.clubId,
      label: 'Entretien stade saison',
      type: 'STADIUM_MAINTENANCE',
    });
  }

  if (input.seasonSalaryDueMinor > 0) {
    transactions.push({
      amountMinor: -input.seasonSalaryDueMinor,
      clubId: input.clubId,
      label: 'Salaires fin de saison',
      type: 'SEASON_SALARY',
    });
  }

  const rankReward = FINANCE_CONSTANTS.rankRewards[tier][input.position - 1] ?? 0;
  if (rankReward > 0) {
    transactions.push({
      amountMinor: rankReward,
      clubId: input.clubId,
      label: `Prime classement ${input.position}er`,
      type: 'SEASON_REWARD',
    });
  }

  if (input.movement === 'PROMOTED') {
    const promotionReward = FINANCE_CONSTANTS.promotionRewards[tier];
    if (promotionReward > 0) {
      transactions.push({
        amountMinor: promotionReward,
        clubId: input.clubId,
        label: 'Prime accession',
        type: 'PROMOTION_REWARD',
      });
    }
  }

  return transactions;
}

export function buildCupRewardTransactions(input: {
  clubId: string;
  competition: Exclude<CompetitionFinanceType, 'CHAMPIONSHIP'>;
  result: CupRewardResult;
}): FinanceTransactionDraft[] {
  const amountMinor = FINANCE_CONSTANTS.cupRewards[input.competition][input.result];
  const competitionLabel = input.competition === 'ALGERIA_CUP'
    ? 'Coupe d’Algérie'
    : input.competition === 'REGIONAL_CUP'
      ? 'Coupe Régionale'
      : input.competition === 'SECTOR_CUP'
        ? 'Coupe Sectorielle'
        : 'Coupe Wilaya';

  return [{
    amountMinor,
    clubId: input.clubId,
    label: `${getCupResultLabel(input.result)} ${competitionLabel}`,
    type: 'CUP_REWARD',
  }];
}

export function calculateTicketIncome(settings: MatchFinanceClubSettings, competition: CompetitionFinanceType) {
  const price = getTicketPrice(settings, competition);
  const attendance = Math.round(settings.capacity * clamp(settings.avgAttendanceRate, 0, 1));
  const ticketRevenue = attendance * price;
  const concessionRevenue = ticketRevenue * clamp(settings.concessionRate, 0, 1);

  return Math.round(ticketRevenue + concessionRevenue);
}

export function defaultTicketSettings(input: {
  divisionLevel: DivisionLevelCode;
  stadiumTicketPriceMinor: number;
}): TicketSettings {
  const base = input.stadiumTicketPriceMinor || getDivisionFinanceConfig(input.divisionLevel).stadiumTicketPriceMinor;

  return clampTicketSettings({
    algeriaCupTicketPriceMinor: Math.round(base * 1.4),
    championshipTicketPriceMinor: base,
    divisionLevel: input.divisionLevel,
    wilayaCupTicketPriceMinor: Math.round(base * 1.18),
  });
}

export function defaultMatchBonuses(input: { divisionLevel: DivisionLevelCode }): MatchBonusSettings {
  const tier = resolveSalaryDivisionTier(input.divisionLevel);
  const defaults: Record<SalaryDivisionTier, MatchBonusSettings> = {
    DIVISION_1: { drawBonusMinor: 45_000, winBonusMinor: 140_000 },
    DIVISION_2: { drawBonusMinor: 30_000, winBonusMinor: 85_000 },
    DIVISION_3: { drawBonusMinor: 18_000, winBonusMinor: 50_000 },
    REGIONAL: { drawBonusMinor: 8_000, winBonusMinor: 24_000 },
    WILAYA: { drawBonusMinor: 4_000, winBonusMinor: 12_000 },
  };

  return defaults[tier];
}

function buildMatchBonusTransactions(input: {
  awayClubId: string;
  homeClubId: string;
  score: { away: number; home: number };
  settingsByClub: Record<string, MatchFinanceClubSettings>;
}) {
  if (input.score.home > input.score.away) {
    return [buildBonusTransaction(input.homeClubId, input.settingsByClub[input.homeClubId]?.winBonusMinor ?? 0, 'Prime de victoire')];
  }
  if (input.score.away > input.score.home) {
    return [buildBonusTransaction(input.awayClubId, input.settingsByClub[input.awayClubId]?.winBonusMinor ?? 0, 'Prime de victoire')];
  }

  return [
    buildBonusTransaction(input.homeClubId, input.settingsByClub[input.homeClubId]?.drawBonusMinor ?? 0, 'Prime de nul'),
    buildBonusTransaction(input.awayClubId, input.settingsByClub[input.awayClubId]?.drawBonusMinor ?? 0, 'Prime de nul'),
  ];
}

function buildBonusTransaction(clubId: string, amountMinor: number, label: string): FinanceTransactionDraft {
  return {
    amountMinor: -Math.max(0, amountMinor),
    clubId,
    label,
    type: 'MATCH_BONUS',
  };
}

function buildSponsorPerformanceTransactions(input: {
  awayClubId: string;
  homeClubId: string;
  score: { away: number; home: number };
  settingsByClub: Record<string, MatchFinanceClubSettings>;
}) {
  const winningClubId = input.score.home > input.score.away
    ? input.homeClubId
    : input.score.away > input.score.home
      ? input.awayClubId
      : null;

  if (!winningClubId) {
    return [];
  }

  const amountMinor = input.settingsByClub[winningClubId]?.sponsorPerformanceWinBonusMinor ?? 0;
  if (amountMinor <= 0) {
    return [];
  }

  return [{
    amountMinor,
    clubId: winningClubId,
    label: 'Bonus victoire Civitaf',
    type: 'SPONSOR' as const,
  }];
}

function getTicketPrice(settings: TicketSettings, competition: CompetitionFinanceType) {
  if (competition === 'ALGERIA_CUP') {
    return settings.algeriaCupTicketPriceMinor;
  }
  if (competition === 'WILAYA_CUP' || competition === 'SECTOR_CUP') {
    return settings.wilayaCupTicketPriceMinor;
  }
  if (competition === 'REGIONAL_CUP') {
    return settings.wilayaCupTicketPriceMinor;
  }

  return settings.championshipTicketPriceMinor;
}

function getTicketRevenueLabel(competition: CompetitionFinanceType) {
  if (competition === 'ALGERIA_CUP') return 'Billetterie Coupe d’Algérie';
  if (competition === 'REGIONAL_CUP') return 'Billetterie Coupe Régionale';
  if (competition === 'SECTOR_CUP') return 'Billetterie Coupe Sectorielle';
  if (competition === 'WILAYA_CUP') return 'Billetterie Coupe Wilaya';
  return 'Billetterie championnat';
}

function getCupResultLabel(result: CupRewardResult) {
  if (result === 'WINNER') return 'Vainqueur';
  if (result === 'RUNNER_UP') return 'Finaliste';
  return 'Demi-finaliste';
}

function getTicketBounds(level: DivisionLevelCode) {
  return FINANCE_CONSTANTS.ticketBounds[resolveSalaryDivisionTier(level)];
}

function calculateSafetyReserve(input: {
  maintenanceMinor: number;
  projectedNetAfterSeasonSalaryMinor: number;
  seasonSalaryDueMinor: number;
}) {
  const salaryReserveMinor = Math.round(input.seasonSalaryDueMinor * 0.55);
  const maintenanceReserveMinor = input.maintenanceMinor * 2;
  const projectedGapMinor = Math.max(0, -input.projectedNetAfterSeasonSalaryMinor);

  return salaryReserveMinor + maintenanceReserveMinor + projectedGapMinor;
}

function calculateSafeTransferBudget(input: {
  budgetMinor: number;
  safetyReserveMinor: number;
}) {
  const spendableMinor = Math.max(0, input.budgetMinor - input.safetyReserveMinor);
  const budgetCapMinor = Math.round(input.budgetMinor * 0.35);

  return Math.max(0, Math.min(spendableMinor, budgetCapMinor));
}

function roundToNearest(value: number, nearest: number) {
  return Math.round(value / nearest) * nearest;
}

function clampRound(value: number, min: number, max: number) {
  return roundToNearest(clamp(value, min, max), 10);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
