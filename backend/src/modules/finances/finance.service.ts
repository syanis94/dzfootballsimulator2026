import { AppError } from '../../http/app-error.js';
import {
  calculateFinanceOverview,
  calculateTicketIncome,
  buildFinanceGuidance,
  clampMatchBonuses,
  clampTicketSettings,
  defaultMatchBonuses,
  defaultTicketSettings,
  getSponsorPerformanceWinBonusMinor,
  listSponsorOffers,
  type MatchFinanceClubSettings,
  type TicketSettings,
} from './finance-engine.js';
import type {
  FinanceClubRecord,
  FinanceOffice,
  FinanceRepository,
} from './finance.types.js';

export class FinanceService {
  constructor(private readonly repository: FinanceRepository) {}

  async getMyClubFinance(userId: string, now = new Date()): Promise<FinanceOffice> {
    let club = await this.findClubOrThrow(userId);
    const settledMaintenance = await this.settleMonthlyMaintenanceIfDue(club, now);
    if (settledMaintenance) {
      club = await this.findClubOrThrow(userId);
    }
    const recentTransactions = await this.repository.listRecentTransactions(club.id);

    return buildFinanceOffice(club, recentTransactions);
  }

  async chooseSponsor(userId: string, input: { sponsorId: string }, now = new Date()) {
    const club = await this.findClubOrThrow(userId);
    const offer = listSponsorOffers({
      divisionLevel: club.divisionLevel,
      reputation: club.reputation,
    }).find((candidate) => candidate.id === input.sponsorId);

    if (!offer) {
      throw new AppError('Ce sponsor n’est pas disponible pour ce club.', 400, 'SPONSOR_NOT_AVAILABLE');
    }

    const activeSponsorIds = new Set(listSponsorOffers({
      divisionLevel: club.divisionLevel,
      reputation: Number.MAX_SAFE_INTEGER,
    }).map((candidate) => candidate.id));
    const currentContractActive = Boolean(
      activeSponsorIds.has(club.sponsorTier) &&
      club.sponsorExpiresAt &&
      club.sponsorExpiresAt.getTime() > now.getTime(),
    );
    if (currentContractActive && club.sponsorTier !== offer.id) {
      throw new AppError('Un contrat sponsor est déjà actif pour cette saison.', 400, 'SPONSOR_CONTRACT_ACTIVE');
    }

    if (club.sponsorTier === offer.id) {
      return this.getMyClubFinance(userId);
    }

    await this.repository.updateSponsor(club.id, {
      sponsorExpiresAt: addDays(now, 365),
      sponsorMonthlyIncomeMinor: offer.guaranteedIncomeMinor,
      sponsorTier: offer.id,
    });
    if (offer.signingBonusMinor > 0) {
      await this.repository.recordTransaction({
        amountMinor: offer.signingBonusMinor,
        clubId: club.id,
        label: `Prime signature ${offer.name}`,
        type: 'SPONSOR',
      });
    }

    return this.getMyClubFinance(userId);
  }

  async updateTicketSettings(userId: string, input: {
    algeriaCupTicketPriceMinor: number;
    championshipTicketPriceMinor: number;
    wilayaCupTicketPriceMinor: number;
  }) {
    const club = await this.findClubOrThrow(userId);
    const settings = clampTicketSettings({
      ...input,
      divisionLevel: club.divisionLevel,
    });

    await this.repository.updateTicketSettings(club.id, settings);
    return this.getMyClubFinance(userId);
  }

  async updateMatchBonuses(userId: string, input: {
    drawBonusMinor: number;
    winBonusMinor: number;
  }) {
    const club = await this.findClubOrThrow(userId);
    const settings = clampMatchBonuses({
      ...input,
      divisionLevel: club.divisionLevel,
    });

    await this.repository.updateMatchBonuses(club.id, settings);
    return this.getMyClubFinance(userId);
  }

  private async findClubOrThrow(userId: string) {
    const club = await this.repository.findClubFinanceByOwnerId(userId);
    if (!club) {
      throw new AppError('Aucun club trouvé pour gérer les finances.', 404, 'CLUB_NOT_FOUND');
    }

    return club;
  }

  private async settleMonthlyMaintenanceIfDue(club: FinanceClubRecord, now: Date) {
    const periodKey = getMonthlyMaintenancePeriodKey(now);
    if (!periodKey || club.stadiumMaintenanceCostMinor <= 0) {
      return false;
    }

    return this.repository.settleMonthlyMaintenance({
      amountMinor: -club.stadiumMaintenanceCostMinor,
      clubId: club.id,
      label: `Maintenance stade ${periodKey}`,
      metadata: {
        periodKey,
      },
      type: 'STADIUM_MAINTENANCE',
    });
  }
}

export function buildFinanceOffice(
  club: FinanceClubRecord,
  recentTransactions: FinanceOffice['recentTransactions'],
): FinanceOffice {
  const ticketSettings = resolveTicketSettings(club);
  const matchBonuses = resolveMatchBonuses(club);
  const sponsorOffers = listSponsorOffers({
    divisionLevel: club.divisionLevel,
    reputation: club.reputation,
  });
  const currentSponsor =
    sponsorOffers.find((offer) => offer.id === club.sponsorTier) ??
    sponsorOffers.find((offer) => offer.seasonIncomeMinor === club.sponsorMonthlyIncomeMinor) ??
    null;
  const contractLocked = Boolean(currentSponsor && club.sponsorExpiresAt && club.sponsorExpiresAt.getTime() > Date.now());
  const matchSettings: MatchFinanceClubSettings = {
    ...ticketSettings,
    ...matchBonuses,
    avgAttendanceRate: club.stadiumAvgAttendanceRate,
    capacity: club.stadiumCapacity,
    concessionRate: club.stadiumConcessionRate,
    sponsorPerformanceWinBonusMinor: getSponsorPerformanceWinBonusMinor({
      divisionLevel: club.divisionLevel,
      sponsorTier: club.sponsorTier,
    }),
    sponsorTier: club.sponsorTier,
  };
  const projectedStadiumIncomeMinor =
    calculateTicketIncome(matchSettings, 'CHAMPIONSHIP') * 2;
  const projectedSponsorIncomeMinor = currentSponsor?.contractType === 'WIN_BONUS'
    ? currentSponsor.seasonIncomeMinor
    : club.sponsorMonthlyIncomeMinor;
  const accounting = calculateFinanceOverview({
    budgetMinor: club.budgetMinor,
    ledger: recentTransactions,
    maintenanceMinor: club.stadiumMaintenanceCostMinor,
    projectedBaseRevenueMinor: club.monthlyRevenueBase,
    projectedSponsorIncomeMinor,
    projectedStadiumIncomeMinor,
    seasonSalaryDueMinor: club.monthlySalaryBill,
  });

  return {
    activeCupTicket: buildActiveCupTicket(club.divisionLevel, ticketSettings),
    accounting,
    club: {
      id: club.id,
      name: club.name,
    },
    guidance: buildFinanceGuidance({
      accounting,
      divisionLevel: club.divisionLevel,
      matchBonuses,
      ticketSettings,
    }),
    matchBonuses,
    recentTransactions,
    sponsors: {
      availableOffers: sponsorOffers,
      contractExpiresAt: currentSponsor ? club.sponsorExpiresAt : null,
      contractLocked,
      current: currentSponsor,
    },
    ticketSettings,
  };
}

function resolveTicketSettings(club: FinanceClubRecord) {
  const defaults = defaultTicketSettings({
    divisionLevel: club.divisionLevel,
    stadiumTicketPriceMinor: club.stadiumTicketPriceMinor,
  });

  return {
    algeriaCupTicketPriceMinor: club.algeriaCupTicketPriceMinor || defaults.algeriaCupTicketPriceMinor,
    championshipTicketPriceMinor: club.championshipTicketPriceMinor || defaults.championshipTicketPriceMinor,
    wilayaCupTicketPriceMinor: club.wilayaCupTicketPriceMinor || defaults.wilayaCupTicketPriceMinor,
  };
}

function resolveMatchBonuses(club: FinanceClubRecord) {
  const defaults = defaultMatchBonuses({
    divisionLevel: club.divisionLevel,
  });

  return {
    drawBonusMinor: club.matchDrawBonusMinor ?? defaults.drawBonusMinor,
    winBonusMinor: club.matchWinBonusMinor ?? defaults.winBonusMinor,
  };
}

function buildActiveCupTicket(
  divisionLevel: FinanceClubRecord['divisionLevel'],
  ticketSettings: TicketSettings,
): FinanceOffice['activeCupTicket'] {
  if (['D1', 'D2', 'NATIONAL1', 'NATIONAL2', 'NATIONAL3'].includes(divisionLevel)) {
    return {
      key: 'algeriaCupTicketPriceMinor',
      label: 'Coupe d’Algérie',
      priceMinor: ticketSettings.algeriaCupTicketPriceMinor,
    };
  }

  if (divisionLevel === 'REGIONAL') {
    return {
      key: 'wilayaCupTicketPriceMinor',
      label: 'Coupe Régionale',
      priceMinor: ticketSettings.wilayaCupTicketPriceMinor,
    };
  }

  if (divisionLevel === 'SECTOR') {
    return {
      key: 'wilayaCupTicketPriceMinor',
      label: 'Coupe Sectorielle',
      priceMinor: ticketSettings.wilayaCupTicketPriceMinor,
    };
  }

  return {
    key: 'wilayaCupTicketPriceMinor',
    label: 'Coupe Wilaya',
    priceMinor: ticketSettings.wilayaCupTicketPriceMinor,
  };
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function getMonthlyMaintenancePeriodKey(now: Date) {
  const algeriaDate = new Date(now.getTime() + 3_600_000);
  const day = algeriaDate.getUTCDate();
  if (day < 15) {
    return null;
  }
  const month = String(algeriaDate.getUTCMonth() + 1).padStart(2, '0');

  return `${algeriaDate.getUTCFullYear()}-${month}`;
}
