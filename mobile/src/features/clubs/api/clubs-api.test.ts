import { clubSchema, clubSetupCatalogSchema, updateClubInputSchema } from './clubs-api';

describe('clubSchema', () => {
  it('parses founded date and real division name for club headers', () => {
    const parsed = clubSchema.parse({
      awayKitId: 'away-01',
      city: 'Bejaia',
      crestId: 'crest-01',
      divisionName: 'Ligue Wilaya Béjaïa - Groupe 1',
      foundedAt: '2026-04-28T20:00:00.000Z',
      homeKitId: 'home-01',
      id: 'club-1',
      name: 'Bejaia FC',
      stadiumName: 'Stade de Bejaia',
      ultrasName: 'Ultras Bejaia',
      wilaya: 'Bejaia',
    });

    expect(parsed.divisionName).toBe('Ligue Wilaya Béjaïa - Groupe 1');
    expect(parsed.foundedAt).toBe('2026-04-28T20:00:00.000Z');
  });
});

describe('clubSetupCatalogSchema', () => {
  it('keeps exact wilaya, city and division names returned by the backend', () => {
    const parsed = clubSetupCatalogSchema.parse({
      wilayas: [
        {
          cities: ['Akbou', 'Sidi Aïch'],
          code: '06',
          division: {
            code: 'wilaya-06-2026-g1',
            name: 'Ligue Wilaya Béjaïa — Groupe 1',
          },
          name: 'Béjaïa',
          regionName: 'Nord-Centre',
          sector: 'NORD',
        },
      ],
    });

    expect(parsed.wilayas[0]).toEqual({
      cities: ['Akbou', 'Sidi Aïch'],
      code: '06',
      division: {
        code: 'wilaya-06-2026-g1',
        name: 'Ligue Wilaya Béjaïa — Groupe 1',
      },
      name: 'Béjaïa',
      regionName: 'Nord-Centre',
      sector: 'NORD',
    });
  });
});

describe('updateClubInputSchema', () => {
  it('accepts only the editable club customization fields', () => {
    const parsed = updateClubInputSchema.parse({
      awayKitId: 'away-07',
      crestId: 'crest-09',
      homeKitId: 'home-04',
      name: 'JS Akbou',
      stadiumName: 'Stade Akbou',
      ultrasName: 'Ultras Soummam',
    });

    expect(parsed).toEqual({
      awayKitId: 'away-07',
      crestId: 'crest-09',
      homeKitId: 'home-04',
      name: 'JS Akbou',
      stadiumName: 'Stade Akbou',
      ultrasName: 'Ultras Soummam',
    });
  });
});
