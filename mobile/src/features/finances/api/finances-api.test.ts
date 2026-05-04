import { financeOfficeResponseSchema } from './finances-api';

describe('financeOfficeResponseSchema', () => {
  it('parses the club finance office with accounting, sponsors and controls', () => {
    const parsed = financeOfficeResponseSchema.parse({
      finance: {
        accounting: {
          budgetMinor: 1_200_000,
          ledgerExpenseMinor: 70_000,
          ledgerNetMinor: 210_000,
          ledgerRevenueMinor: 280_000,
          maintenanceMinor: 15_000,
          projectedBaseRevenueMinor: 20_000,
          projectedExpenseBeforeSalaryMinor: 15_000,
          projectedNetAfterSeasonSalaryMinor: -857_800,
          projectedNetBeforeSalaryMinor: 92_200,
          projectedRevenueMinor: 107_200,
          projectedSponsorIncomeMinor: 35_000,
          projectedStadiumIncomeMinor: 52_200,
          seasonSalaryDueMinor: 950_000,
        },
        club: {
          id: 'club-1',
          name: 'JS Akbou',
        },
        matchBonuses: {
          drawBonusMinor: 4_000,
          winBonusMinor: 12_000,
        },
        recentTransactions: [
          {
            amountMinor: 97_200,
            clubId: 'club-1',
            createdAt: '2026-05-02T10:00:00.000Z',
            id: 'tx-1',
            label: 'Billetterie championnat',
            type: 'TICKET_REVENUE',
          },
        ],
        sponsors: {
          availableOffers: [
            {
              id: 'LOCAL_COMMUNITY',
              name: 'Partenaire local',
              reputationRequired: 0,
              seasonIncomeMinor: 35_000,
              signingBonusMinor: 6_000,
              tier: 'LOCAL',
            },
          ],
          current: {
            id: 'LOCAL_COMMUNITY',
            name: 'Partenaire local',
            reputationRequired: 0,
            seasonIncomeMinor: 35_000,
            signingBonusMinor: 6_000,
            tier: 'LOCAL',
          },
        },
        activeCupTicket: {
          key: 'wilayaCupTicketPriceMinor',
          label: 'Coupe Wilaya',
          priceMinor: 180,
        },
        ticketSettings: {
          algeriaCupTicketPriceMinor: 210,
          championshipTicketPriceMinor: 150,
          wilayaCupTicketPriceMinor: 180,
        },
      },
    });

    expect(parsed.finance.accounting.seasonSalaryDueMinor).toBe(950_000);
    expect(parsed.finance.sponsors.current?.id).toBe('LOCAL_COMMUNITY');
    expect(parsed.finance.activeCupTicket.label).toBe('Coupe Wilaya');
    expect(parsed.finance.ticketSettings.championshipTicketPriceMinor).toBe(150);
  });
});
