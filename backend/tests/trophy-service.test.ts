import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  TrophyService,
  buildTrophyOffice,
  resolveChampionshipTrophyType,
  resolveCupTrophyType,
  trophyCatalog,
  type ClubTrophyRecord,
  type TrophyRepository,
} from '../src/modules/trophies/trophy.service.js';

describe('TrophyService', () => {
  it('builds a complete trophy catalog with counters and recent history', () => {
    const office = buildTrophyOffice({
      club: { id: 'club-1', name: 'Bejaia FC' },
      records: [
        trophyRecord('CHAMPION_WILAYA', 'Saison 1 2026', '2026-06-01T12:00:00.000Z'),
        trophyRecord('CUP_WILAYA', 'Saison 1 2026', '2026-06-03T12:00:00.000Z'),
      ],
    });

    assert.equal(office.totals.all, 2);
    assert.equal(office.totals.championships, 1);
    assert.equal(office.totals.cups, 1);
    assert.equal(office.trophies.find((item) => item.type === 'CHAMPION_WILAYA')?.count, 1);
    assert.equal(office.trophies.find((item) => item.type === 'CHAMPION_REGIONAL')?.count, 0);
    assert.equal(office.recent[0]?.title, 'Coupe Wilaya');
    assert.equal(office.recent[0]?.detail, 'Coupe Wilaya - Saison 1 2026');
  });

  it('records trophies idempotently for the same club, season and title', async () => {
    const repository = createMemoryTrophyRepository();
    const service = new TrophyService(repository);

    await service.recordClubTrophy({
      clubId: 'club-1',
      seasonId: 'season-1',
      type: 'CHAMPION_WILAYA',
      wonAt: new Date('2026-06-01T12:00:00.000Z'),
    });
    await service.recordClubTrophy({
      clubId: 'club-1',
      seasonId: 'season-1',
      type: 'CHAMPION_WILAYA',
      wonAt: new Date('2026-06-01T12:00:00.000Z'),
    });

    const office = await service.getMyClubTrophies('manager-1');

    assert.equal(repository.records.length, 1);
    assert.equal(office.totals.all, 1);
    assert.equal(office.trophies.find((item) => item.type === 'CHAMPION_WILAYA')?.count, 1);
  });

  it('resolves championship and sector cup trophy titles', () => {
    assert.equal(resolveChampionshipTrophyType('WILAYA'), 'CHAMPION_WILAYA');
    assert.equal(resolveChampionshipTrophyType('REGIONAL'), 'CHAMPION_REGIONAL');
    assert.equal(resolveChampionshipTrophyType('D1'), null);
    assert.equal(resolveChampionshipTrophyType('D2'), null);
    assert.equal(resolveCupTrophyType('SECTOR_CUP', { wilayaName: 'Béjaïa', sector: 'NORD' } as any), 'CUP_CENTRE');
    assert.equal(resolveCupTrophyType('SECTOR_CUP', { wilayaName: 'Bejaia' } as any), 'CUP_CENTRE');
    assert.equal(resolveCupTrophyType('SECTOR_CUP', { wilayaName: 'Sétif', sector: 'NORD' } as any), 'CUP_EAST');
    assert.equal(resolveCupTrophyType('SECTOR_CUP', { wilayaName: 'Oran' } as any), 'CUP_WEST');
    assert.equal(resolveCupTrophyType('SECTOR_CUP', { wilayaName: 'Adrar' } as any), 'CUP_SOUTH');
    assert.equal(resolveCupTrophyType('ALGERIA_CUP', null), 'CUP_ALGERIA');
  });

  it('keeps the visible catalog on current DZ Match titles only', () => {
    assert.equal(trophyCatalog.some((item) => item.label === 'Champion Ligue 1'), false);
    assert.equal(trophyCatalog.some((item) => item.label === 'Champion Ligue 2'), false);
    assert.equal(trophyCatalog.some((item) => item.label === 'Coupe Nord'), false);
    assert.equal(trophyCatalog.some((item) => item.label === 'Coupe Centre'), true);
  });

  it('shows only the club sector cup in the trophy catalog', () => {
    const centreOffice = buildTrophyOffice({
      club: { id: 'club-1', name: 'Bejaia FC', wilayaName: 'Béjaïa' } as any,
      records: [],
    });
    const estOffice = buildTrophyOffice({
      club: { id: 'club-2', name: 'Setif FC', wilayaName: 'Sétif' } as any,
      records: [],
    });

    assert.equal(centreOffice.trophies.some((item) => item.label === 'Coupe Centre'), true);
    assert.equal(centreOffice.trophies.some((item) => item.label === 'Coupe Est'), false);
    assert.equal(centreOffice.trophies.some((item) => item.label === 'Coupe Ouest'), false);
    assert.equal(centreOffice.trophies.some((item) => item.label === 'Coupe Sud'), false);
    assert.equal(estOffice.trophies.some((item) => item.label === 'Coupe Est'), true);
    assert.equal(estOffice.trophies.some((item) => item.label === 'Coupe Centre'), false);
  });
});

function trophyRecord(
  type: ClubTrophyRecord['type'],
  seasonName: string,
  wonAt: string,
): ClubTrophyRecord {
  return {
    id: `${type}-${seasonName}`,
    season: {
      code: seasonName.replace(/\s+/g, '-').toLowerCase(),
      id: `${seasonName}-id`,
      name: seasonName,
    },
    type,
    wonAt: new Date(wonAt),
  };
}

function createMemoryTrophyRepository() {
  const records: ClubTrophyRecord[] = [];
  const repository: TrophyRepository & { records: ClubTrophyRecord[] } = {
    records,
    async findClubByOwnerId(userId) {
      if (userId !== 'manager-1') {
        return null;
      }

      return {
        id: 'club-1',
        name: 'Bejaia FC',
      };
    },
    async listClubTrophies(clubId) {
      return records.filter((record) => record.id.startsWith(`${clubId}:`));
    },
    async recordClubTrophy(input) {
      const id = `${input.clubId}:${input.seasonId}:${input.type}`;
      if (records.some((record) => record.id === id)) {
        return false;
      }

      records.push({
        id,
        season: {
          code: input.seasonId,
          id: input.seasonId,
          name: input.seasonId === 'season-1' ? 'Saison 1 2026' : input.seasonId,
        },
        type: input.type,
        wonAt: input.wonAt,
      });
      return true;
    },
  };

  return repository;
}
