import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  TransferMarketService,
  buildTransferMarketOffice,
  resolveTransferWindow,
  type TransferMarketPlayerRecord,
  type TransferMarketRepository,
} from '../src/modules/transfers/transfer-market.service.js';

describe('TransferMarketService', () => {
  it('keeps negotiations open when the mercato is closed but defers player arrival', () => {
    const window = resolveTransferWindow(
      {
        endsAt: new Date('2026-07-30T00:00:00.000Z'),
        startsAt: new Date('2026-05-01T00:00:00.000Z'),
      },
      new Date('2026-05-20T12:00:00.000Z'),
    );

    assert.equal(window.isOpen, false);
    assert.equal(window.negotiationsAllowed, true);
    assert.equal(window.arrivalMode, 'NEXT_WINDOW');
    assert.equal(window.arrivalLabel, 'Arrivée au prochain mercato');
    assert.equal(window.nextWindowLabel, 'Mercato hivernal');
  });

  it('shows the winter break as the next window once the season has started', () => {
    const window = resolveTransferWindow(
      {
        endsAt: new Date('2026-06-01T00:00:00.000Z'),
        startsAt: new Date('2026-05-06T00:00:00.000Z'),
      },
      new Date('2026-05-06T12:00:00.000Z'),
    );

    assert.equal(window.isOpen, false);
    assert.equal(window.arrivalMode, 'NEXT_WINDOW');
    assert.equal(window.nextWindowLabel, 'Mercato hivernal');
    assert.equal(window.nextWindowOpensAt, '2026-05-19T00:00:00.000Z');
    assert.equal(window.nextWindowClosesAt, '2026-05-22T00:00:00.000Z');
  });

  it('marks accepted deals as immediate during the 10 day post-season summer window', () => {
    const window = resolveTransferWindow(
      {
        endsAt: new Date('2026-07-30T00:00:00.000Z'),
        startsAt: new Date('2026-05-01T00:00:00.000Z'),
      },
      new Date('2026-08-04T12:00:00.000Z'),
    );

    assert.equal(window.isOpen, true);
    assert.equal(window.code, 'SUMMER');
    assert.equal(window.arrivalMode, 'IMMEDIATE');
    assert.equal(window.arrivalLabel, 'Arrivée immédiate');
    assert.equal(window.currentWindowLabel, 'Mercato estival');
  });

  it('shows only free and listed players, merging released contracts into free agents', () => {
    const office = buildTransferMarketOffice({
      club: {
        budgetMinor: 24_000_000,
        divisionLevel: 'WILAYA',
        id: 'club-1',
        name: 'Bejaia FC',
        transferPressure: 14,
      },
      players: [
        marketPlayer('free-1', 'Nadir Aouali', null, null, 24, 61, 72, 'CM', 1_600_000, 160_000),
        marketPlayer('listed-1', 'Fares Bellil', 'bot-1', 'NC Bordj', 27, 64, 69, 'CB', 2_400_000, 210_000, 'BOT'),
        marketPlayer('released-1', 'Islam Cherifi', null, null, 22, 58, 75, 'LW', null, null),
        marketPlayer('current-1', 'Karim Bouali', 'club-1', 'Bejaia FC', 21, 67, 78, 'ST', 4_200_000, 320_000, 'HUMAN'),
        marketPlayer('retired-1', 'Sofiane Mahi', null, null, 38, 66, 66, 'GK', 800_000, 80_000),
      ],
      now: new Date('2026-05-20T12:00:00.000Z'),
      season: {
        endsAt: new Date('2026-07-30T00:00:00.000Z'),
        startsAt: new Date('2026-05-01T00:00:00.000Z'),
      },
    });

    assert.equal(office.players.length, 3);
    assert.deepEqual(
      office.players.map((player) => player.id).sort(),
      ['free-1', 'listed-1', 'released-1'],
    );
    assert.equal(office.players.find((player) => player.id === 'free-1')?.source, 'FREE_AGENT');
    assert.equal(office.players.find((player) => player.id === 'free-1')?.preferredFoot, 'LEFT');
    assert.equal(office.players.find((player) => player.id === 'listed-1')?.source, 'LISTED_BY_CLUB');
    assert.equal(office.players.find((player) => player.id === 'released-1')?.source, 'FREE_AGENT');
    assert.deepEqual(office.filters.sources, ['ALL', 'FREE_AGENT', 'LISTED_BY_CLUB']);
    assert.equal(office.filters.priceMinor.max, Math.max(...office.players.map((player) => player.valueMinor)));
    assert.equal(office.summary.availablePlayers, 3);
    assert.equal(office.summary.freeAgents, 2);
    assert.equal(office.summary.retiredFiltered, 1);
    assert.equal(office.summary.safeTransferBudgetMinor, 8_400_000);
  });

  it('keeps a human listed player visible even when many free agents are available', () => {
    const freeAgents = Array.from({ length: 70 }, (_, index) =>
      marketPlayer(
        `free-${index + 1}`,
        `Joueur Libre ${index + 1}`,
        null,
        null,
        20 + (index % 9),
        58,
        76,
        'CM',
        1_500_000,
        140_000,
      ),
    );

    const office = buildTransferMarketOffice({
      club: {
        budgetMinor: 24_000_000,
        divisionId: 'division-bej-1',
        divisionLevel: 'WILAYA',
        id: 'club-1',
        name: 'Bejaia FC',
        regionId: 'region-centre',
        sector: 'NORD',
        transferPressure: 14,
        wilayaId: 'wilaya-bejaia',
      },
      players: [
        ...freeAgents,
        marketPlayer('human-listed-1', 'Ali Vendeur', 'seller-human-1', 'US Akbou', 24, 56, 68, 'ST', 1_900_000, 150_000, 'HUMAN', null, {
          clubDivisionId: 'division-bej-1',
          clubDivisionLevel: 'WILAYA',
          clubRegionId: 'region-centre',
          clubSector: 'NORD',
          clubWilayaId: 'wilaya-bejaia',
          isTransferListed: true,
        }),
      ],
      now: new Date('2026-05-20T12:00:00.000Z'),
      season: {
        endsAt: new Date('2026-07-30T00:00:00.000Z'),
        startsAt: new Date('2026-05-01T00:00:00.000Z'),
      },
    });

    assert.equal(office.players.length, 48);
    assert.equal(office.players.some((player) => player.id === 'human-listed-1'), true);
    assert.equal(office.summary.listedByClub, 1);
  });

  it('normalizes old oversized contract values for beginner market display', () => {
    const office = buildTransferMarketOffice({
      club: {
        budgetMinor: 23_600_000,
        divisionLevel: 'WILAYA',
        id: 'club-1',
        name: 'Bejaia FC',
        transferPressure: 14,
      },
      players: [
        marketPlayer('legacy-1', 'Nassim Kaci', 'bot-1', 'NC Bordj', 24, 61, 72, 'CM', 79_600_000, 160_000, 'BOT'),
      ],
      now: new Date('2026-05-20T12:00:00.000Z'),
      season: {
        endsAt: new Date('2026-07-30T00:00:00.000Z'),
        startsAt: new Date('2026-05-01T00:00:00.000Z'),
      },
    });

    const player = office.players[0]!;

    assert.ok(player.valueMinor <= office.summary.safeTransferBudgetMinor);
    assert.ok(player.releaseClauseMinor !== null);
    assert.ok(player.releaseClauseMinor <= Math.round(player.valueMinor * 1.8));
  });

  it('labels active negotiations and hides already accepted targets from the market', () => {
    const office = buildTransferMarketOffice({
      club: {
        budgetMinor: 24_000_000,
        divisionLevel: 'WILAYA',
        id: 'club-1',
        name: 'Bejaia FC',
        transferPressure: 14,
      },
      players: [
        marketPlayer('active-1', 'Fares Bellil', 'bot-1', 'NC Bordj', 27, 64, 69, 'CB', 2_400_000, 210_000, 'BOT', 'ACTIVE'),
        marketPlayer('accepted-1', 'Nadir Aouali', null, null, 24, 61, 72, 'CM', 1_600_000, 160_000, null, 'AGREEMENT'),
        marketPlayer('free-1', 'Islam Cherifi', null, null, 22, 58, 75, 'LW', null, null),
      ],
      now: new Date('2026-05-20T12:00:00.000Z'),
      season: {
        endsAt: new Date('2026-07-30T00:00:00.000Z'),
        startsAt: new Date('2026-05-01T00:00:00.000Z'),
      },
    });

    assert.equal(office.players.some((player) => player.id === 'accepted-1'), false);
    assert.equal(office.players.find((player) => player.id === 'active-1')?.negotiationStatusLabel, 'Déjà en négociation');
    assert.equal(office.summary.availablePlayers, 2);
  });

  it('limits a Wilaya club market to free agents and local or nearby clubs', () => {
    const office = buildTransferMarketOffice({
      club: {
        budgetMinor: 24_000_000,
        divisionId: 'division-bej-1',
        divisionLevel: 'WILAYA',
        id: 'club-1',
        name: 'Bejaia FC',
        regionId: 'region-centre',
        sector: 'NORD',
        transferPressure: 14,
        wilayaId: 'wilaya-bejaia',
      },
      players: [
        marketPlayer('free-1', 'Nadir Aouali', null, null, 24, 61, 72, 'CM', 1_600_000, 160_000),
        marketPlayer('same-wilaya', 'Fares Bejaoui', 'bot-bej', 'NC Bordj', 27, 64, 69, 'CB', 2_400_000, 210_000, 'BOT', null, {
          clubDivisionId: 'division-bej-2',
          clubDivisionLevel: 'WILAYA',
          clubRegionId: 'region-centre',
          clubSector: 'NORD',
          clubWilayaId: 'wilaya-bejaia',
        }),
        marketPlayer('near-region', 'Walid Bouiri', 'bot-bouira', 'IB Bouira', 23, 60, 72, 'LW', 1_900_000, 150_000, 'BOT', null, {
          clubDivisionId: 'division-bouira-1',
          clubDivisionLevel: 'WILAYA',
          clubRegionId: 'region-centre',
          clubSector: 'NORD',
          clubWilayaId: 'wilaya-bouira',
        }),
        marketPlayer('far-wilaya', 'Sofiane Orani', 'bot-oran', 'MC Oran B', 22, 60, 74, 'CM', 1_800_000, 150_000, 'BOT', null, {
          clubDivisionId: 'division-oran-1',
          clubDivisionLevel: 'WILAYA',
          clubRegionId: 'region-ouest',
          clubSector: 'OUEST',
          clubWilayaId: 'wilaya-oran',
        }),
        marketPlayer('too-high', 'Nassim National', 'bot-nat', 'US Nationale', 25, 66, 76, 'ST', 4_800_000, 340_000, 'BOT', null, {
          clubDivisionId: 'division-national-3',
          clubDivisionLevel: 'NATIONAL3',
          clubRegionId: null,
          clubSector: null,
          clubWilayaId: null,
        }),
      ],
      now: new Date('2026-05-20T12:00:00.000Z'),
      season: {
        endsAt: new Date('2026-07-30T00:00:00.000Z'),
        startsAt: new Date('2026-05-01T00:00:00.000Z'),
      },
    });

    assert.deepEqual(
      office.players.map((player) => player.id).sort(),
      ['free-1', 'near-region', 'same-wilaya'],
    );
  });

  it('opens the transfer market nationally once the club reaches a national level', () => {
    const office = buildTransferMarketOffice({
      club: {
        budgetMinor: 80_000_000,
        divisionId: 'division-n2',
        divisionLevel: 'NATIONAL2',
        id: 'club-1',
        name: 'Bejaia FC',
        regionId: 'region-centre',
        sector: 'NORD',
        transferPressure: 8,
        wilayaId: 'wilaya-bejaia',
      },
      players: [
        marketPlayer('far-wilaya', 'Sofiane Orani', 'bot-oran', 'MC Oran B', 22, 60, 74, 'CM', 1_800_000, 150_000, 'BOT', null, {
          clubDivisionId: 'division-oran-1',
          clubDivisionLevel: 'WILAYA',
          clubRegionId: 'region-ouest',
          clubSector: 'OUEST',
          clubWilayaId: 'wilaya-oran',
        }),
        marketPlayer('national-1', 'Nassim National', 'bot-nat', 'US Nationale', 25, 66, 76, 'ST', 4_800_000, 340_000, 'BOT', null, {
          clubDivisionId: 'division-national-3',
          clubDivisionLevel: 'NATIONAL3',
          clubRegionId: null,
          clubSector: null,
          clubWilayaId: null,
        }),
      ],
      now: new Date('2026-05-20T12:00:00.000Z'),
      season: {
        endsAt: new Date('2026-07-30T00:00:00.000Z'),
        startsAt: new Date('2026-05-01T00:00:00.000Z'),
      },
    });

    assert.deepEqual(
      office.players.map((player) => player.id).sort(),
      ['far-wilaya', 'national-1'],
    );
  });

  it('compresses old high Wilaya ratings for beginner market display', () => {
    const office = buildTransferMarketOffice({
      club: {
        budgetMinor: 23_600_000,
        divisionLevel: 'WILAYA',
        id: 'club-1',
        name: 'Bejaia FC',
        transferPressure: 14,
      },
      players: [
        marketPlayer('legacy-rating-1', 'Yanis Briki', 'bot-1', 'NC Bordj', 21, 63, 88, 'AM', 3_200_000, 160_000, 'BOT'),
      ],
      now: new Date('2026-05-20T12:00:00.000Z'),
      season: {
        endsAt: new Date('2026-07-30T00:00:00.000Z'),
        startsAt: new Date('2026-05-01T00:00:00.000Z'),
      },
    });

    const player = office.players[0]!;

    assert.equal(player.overall, 54);
    assert.equal(player.potential, 75);
  });

  it('loads the authenticated club transfer market', async () => {
    const repository = createMemoryTransferMarketRepository();
    const service = new TransferMarketService(repository, () => new Date('2026-05-20T12:00:00.000Z'));

    const office = await service.getMyTransferMarket('manager-1');

    assert.equal(office.club.name, 'Bejaia FC');
    assert.equal(office.window.negotiationsAllowed, true);
    assert.equal(office.players.some((player) => player.source === 'FREE_AGENT'), true);
    assert.equal(office.players.some((player) => player.source === 'LISTED_BY_CLUB'), true);
    assert.equal(office.players.some((player) => player.source === 'RELEASED_CONTRACT' as any), false);
    assert.equal(office.players.find((player) => player.id === 'free-1')?.preferredFoot, 'LEFT');
    assert.equal(office.players.some((player) => player.age > 37), false);
  });
});

function marketPlayer(
  id: string,
  displayName: string,
  clubId: string | null,
  clubName: string | null,
  age: number,
  overall: number,
  potential: number,
  position: TransferMarketPlayerRecord['position'],
  valueMinor: number | null,
  salaryMinor: number | null,
  clubKind: TransferMarketPlayerRecord['clubKind'] = null,
  negotiationStatus: TransferMarketPlayerRecord['negotiationStatus'] = null,
  overrides: Partial<Pick<TransferMarketPlayerRecord,
    'clubDivisionId' | 'clubDivisionLevel' | 'clubRegionId' | 'clubSector' | 'clubWilayaId' | 'isTransferListed'
  >> = {},
): TransferMarketPlayerRecord {
  return {
    attributes: {
      agility: 58,
      crossing: 57,
      decisions: 56,
      dribbling: 59,
      finishing: 55,
      handling: 50,
      heading: 54,
      leadership: 52,
      pace: 60,
      passing: 61,
      positioning: 57,
      reflexes: 50,
      setPieces: 53,
      stamina: 62,
      strength: 58,
      tackling: 56,
      technique: 60,
      vision: 59,
      workRate: 63,
    },
    age,
    clubId,
    clubDivisionId: overrides.clubDivisionId ?? null,
    clubDivisionLevel: overrides.clubDivisionLevel ?? null,
    clubKind,
    clubName,
    clubRegionId: overrides.clubRegionId ?? null,
    clubSector: overrides.clubSector ?? null,
    clubWilayaId: overrides.clubWilayaId ?? null,
    contract: valueMinor === null && salaryMinor === null
      ? null
      : {
          expiresAt: new Date('2027-06-30T00:00:00.000Z'),
          releaseClauseMinor: valueMinor ? Math.round(valueMinor * 1.6) : null,
          salaryMinor: salaryMinor ?? 0,
          valueMinor: valueMinor ?? 0,
        },
    displayName,
    id,
    isTransferListed: overrides.isTransferListed,
    negotiationStatus,
    overall,
    position,
    preferredFoot: id === 'free-1' ? 'LEFT' : id === 'listed-1' ? 'RIGHT' : 'BOTH',
    potential,
  };
}

function createMemoryTransferMarketRepository(): TransferMarketRepository {
  return {
    async findClubByOwnerId(userId) {
      if (userId !== 'manager-1') return null;

      return {
        budgetMinor: 24_000_000,
        divisionId: 'division-bej-1',
        divisionLevel: 'WILAYA',
        id: 'club-1',
        name: 'Bejaia FC',
        regionId: 'region-centre',
        season: {
          endsAt: new Date('2026-07-30T00:00:00.000Z'),
          id: 'season-1',
          name: 'Saison 2026',
          startsAt: new Date('2026-05-01T00:00:00.000Z'),
        },
        sector: 'NORD',
        transferPressure: 14,
        wilayaId: 'wilaya-bejaia',
      };
    },
    async listMarketPlayers() {
      return [
        marketPlayer('free-1', 'Nadir Aouali', null, null, 24, 61, 72, 'CM', 1_600_000, 160_000),
        marketPlayer('listed-1', 'Fares Bellil', 'bot-1', 'NC Bordj', 27, 64, 69, 'CB', 2_400_000, 210_000, 'BOT'),
        marketPlayer('retired-1', 'Sofiane Mahi', null, null, 38, 66, 66, 'GK', 800_000, 80_000),
      ];
    },
  };
}
