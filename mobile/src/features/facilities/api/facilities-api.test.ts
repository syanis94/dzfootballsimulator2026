import { facilitiesOfficeSchema } from './facilities-api';

describe('facilitiesOfficeSchema', () => {
  it('parses dynamic generated boost balances', () => {
    const parsed = facilitiesOfficeSchema.parse({
      boostBalances: [
        {
          balance: 3,
          dailyAmount: 2,
          label: 'Boost soins',
          maxPending: 10,
          pending: 1,
          type: 'CARE',
        },
        {
          balance: 7,
          dailyAmount: 4,
          label: 'Boost attribut',
          maxPending: 10,
          pending: 0,
          type: 'ATTRIBUTE',
        },
      ],
      budgetMinor: 42_500_000,
      club: {
        id: 'club-1',
        name: 'Bejaia FC',
      },
      facilities: [],
      maintenanceMinor: 1_250_000,
    });

    expect(parsed.boostBalances).toEqual([
      {
        balance: 3,
        dailyAmount: 2,
        label: 'Boost soins',
        maxPending: 10,
        pending: 1,
        type: 'CARE',
      },
      {
        balance: 7,
        dailyAmount: 4,
        label: 'Boost attribut',
        maxPending: 10,
        pending: 0,
        type: 'ATTRIBUTE',
      },
    ]);
  });
});
