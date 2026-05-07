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
              contractType: 'SEASON',
              description: 'Contrat simple et sécurisé.',
              guaranteedIncomeMinor: 490_000,
              id: 'MOBILIZ',
              name: 'Mobiliz',
              payoutLabel: 'Contrat saison',
              reputationRequired: 0,
              recurringIncomeMinor: 0,
              riskLabel: 'Stable',
              seasonIncomeMinor: 490_000,
              signingBonusMinor: 20_000,
              tier: 'SEASON',
              winBonusMinor: 0,
            },
          ],
          contractExpiresAt: '2026-12-31T00:00:00.000Z',
          contractLocked: true,
          current: {
            contractType: 'SEASON',
            guaranteedIncomeMinor: 490_000,
            id: 'MOBILIZ',
            name: 'Mobiliz',
            payoutLabel: 'Contrat saison',
            reputationRequired: 0,
            recurringIncomeMinor: 0,
            riskLabel: 'Stable',
            seasonIncomeMinor: 490_000,
            signingBonusMinor: 20_000,
            tier: 'SEASON',
            winBonusMinor: 0,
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
        guidance: {
          matchBonusBounds: {
            draw: { maxMinor: 10_000, minMinor: 0, recommendedMinor: 4_000 },
            win: { maxMinor: 30_000, minMinor: 0, recommendedMinor: 12_000 },
          },
          rewards: {
            algeriaCupWinnerMinor: 3_000_000,
            championMinor: 320_000,
            promotionMinor: 240_000,
            runnerUpMinor: 190_000,
            thirdPlaceMinor: 110_000,
            wilayaCupWinnerMinor: 220_000,
          },
          ticketBounds: {
            algeriaCup: { maxMinor: 450, minMinor: 120, recommendedMinor: 210 },
            championship: { maxMinor: 250, minMinor: 80, recommendedMinor: 150 },
            wilayaCup: { maxMinor: 300, minMinor: 100, recommendedMinor: 180 },
          },
          transferPlan: {
            averageTargetPlayerValueMinor: 0,
            maxSuggestedSignings: 5,
            safeTransferBudgetMinor: 0,
            safetyReserveMinor: 1_000_000,
          },
        },
      },
    });

    expect(parsed.finance.accounting.seasonSalaryDueMinor).toBe(950_000);
    expect(parsed.finance.sponsors.current?.id).toBe('MOBILIZ');
    expect(parsed.finance.sponsors.contractLocked).toBe(true);
    expect(parsed.finance.activeCupTicket.label).toBe('Coupe Wilaya');
    expect(parsed.finance.ticketSettings.championshipTicketPriceMinor).toBe(150);
    expect(parsed.finance.guidance?.ticketBounds.championship.maxMinor).toBe(250);
  });
});
