import { AppError } from '../../http/app-error.js';
import {
  calculateFinanceOverview,
  calculateTicketIncome,
  clampMatchBonuses,
  clampTicketSettings,
  defaultMatchBonuses,
  defaultTicketSettings,
  listSponsorOffers,
  type MatchFinanceClubSettings,
} from './finance-engine.js';
import type {
  FinanceClubRecord,
  FinanceOffice,
  FinanceRepository,
} from './finance.types.js';

export class FinanceService {
  constructor(private readonly repository: FinanceRepository) {}

  async getMyClubFinance(userId: string): Promise<FinanceOffice> {
    const club = await this.findClubOrThrow(userId);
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

    const currentContractActive = Boolean(club.sponsorExpiresAt && club.sponsorExpiresAt.getTime() > now.getTime());
    if (currentContractActive && club.sponsorTier !== offer.id) {
      throw new AppError('Un contrat sponsor est déjà actif pour cette saison.', 400, 'SPONSOR_CONTRACT_ACTIVE');
    }

    if (club.sponsorTier === offer.id) {
      return this.getMyClubFinance(userId);
    }

    await this.repository.updateSponsor(club.id, {
      sponsorExpiresAt: addDays(now, 365),
      sponsorMonthlyIncomeMinor: offer.seasonIncomeMinor,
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
  const matchSettings: MatchFinanceClubSettings = {
    ...ticketSettings,
    ...matchBonuses,
    avgAttendanceRate: club.stadiumAvgAttendanceRate,
    capacity: club.stadiumCapacity,
    concessionRate: club.stadiumConcessionRate,
  };
  const projectedStadiumIncomeMinor =
    calculateTicketIncome(matchSettings, 'CHAMPIONSHIP') * 2;

  return {
    accounting: calculateFinanceOverview({
      budgetMinor: club.budgetMinor,
      ledger: recentTransactions,
      maintenanceMinor: club.stadiumMaintenanceCostMinor,
      projectedBaseRevenueMinor: club.monthlyRevenueBase,
      projectedSponsorIncomeMinor: club.sponsorMonthlyIncomeMinor,
      projectedStadiumIncomeMinor,
      seasonSalaryDueMinor: club.monthlySalaryBill,
    }),
    club: {
      id: club.id,
      name: club.name,
    },
    matchBonuses,
    recentTransactions,
    sponsors: {
      availableOffers: sponsorOffers,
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
    drawBonusMinor: club.matchDrawBonusMinor || defaults.drawBonusMinor,
    winBonusMinor: club.matchWinBonusMinor || defaults.winBonusMinor,
  };
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}
