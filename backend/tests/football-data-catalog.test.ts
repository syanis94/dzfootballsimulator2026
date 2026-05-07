import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { toWilayaCatalogResponse } from '../src/modules/football-data/football-data.catalog.js';

describe('toWilayaCatalogResponse', () => {
  it('returns wilayas with exact city names and current division metadata', () => {
    const response = toWilayaCatalogResponse([
      {
        cities: [{ name: 'Akbou' }, { name: 'Sidi Aïch' }],
        code: '06',
        divisions: [
          {
            code: 'wilaya-06-2026-g1',
            name: 'Ligue Wilaya Béjaïa — Groupe 1',
          },
        ],
        name: 'Béjaïa',
        region: {
          name: 'Nord-Centre',
        },
        sector: 'NORD',
      },
      {
        cities: [{ name: 'Tamanrasset' }],
        code: '11',
        divisions: [],
        name: 'Tamanrasset',
        region: null,
        sector: 'SUD',
      },
    ]);

    assert.equal(response.crests.length, 100);
    assert.equal(response.crests[0]?.id, 'crest-01');
    assert.equal(response.crests.at(-1)?.id, 'crest-100');
    assert.equal(response.homeKits.length, 10);
    assert.equal(response.homeKits[0]?.id, 'home-01');
    assert.equal(response.awayKits.length, 10);
    assert.equal(response.awayKits[0]?.id, 'away-01');
    assert.deepEqual(response.wilayas, [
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
      {
        cities: ['Tamanrasset'],
        code: '11',
        division: null,
        name: 'Tamanrasset',
        regionName: null,
        sector: 'SUD',
      },
    ]);
  });
});
