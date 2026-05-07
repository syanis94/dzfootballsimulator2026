import { AppError } from '../../http/app-error.js';
import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';

export type TrophyCategory = 'CHAMPIONSHIP' | 'CUP';
export type TrophyCupZone = 'CENTRE' | 'EST' | 'OUEST' | 'SUD';
export type TrophySector = TrophyCupZone | 'NORD';
export type TrophyCupContext = {
  regionName?: string | null;
  sector?: TrophySector | null;
  wilayaName?: string | null;
};
export type TrophyCompetitionType = 'ALGERIA_CUP' | 'REGIONAL_CUP' | 'SECTOR_CUP' | 'WILAYA_CUP';
export type TrophyType =
  | 'CHAMPION_WILAYA'
  | 'CHAMPION_SECTOR'
  | 'CHAMPION_REGIONAL'
  | 'CHAMPION_NATIONAL_3'
  | 'CHAMPION_NATIONAL_2'
  | 'CHAMPION_NATIONAL_1'
  | 'CHAMPION_LIGUE_2'
  | 'CHAMPION_LIGUE_1'
  | 'CUP_WILAYA'
  | 'CUP_REGIONAL'
  | 'CUP_CENTRE'
  | 'CUP_EAST'
  | 'CUP_WEST'
  | 'CUP_SOUTH'
  | 'CUP_NORTH'
  | 'CUP_ALGERIA';

export type TrophyCatalogItem = {
  assetKey: string;
  category: TrophyCategory;
  label: string;
  order: number;
  type: TrophyType;
};

export type TrophyClub = {
  id: string;
  name: string;
} & TrophyCupContext;

export type ClubTrophyRecord = {
  id: string;
  season: {
    code: string;
    id: string;
    name: string;
  };
  type: TrophyType;
  wonAt: Date;
};

export type TrophyRepository = {
  findClubByOwnerId: (userId: string) => Promise<TrophyClub | null>;
  listClubTrophies: (clubId: string) => Promise<ClubTrophyRecord[]>;
  recordClubTrophy: (input: RecordClubTrophyInput) => Promise<boolean>;
};

export type RecordClubTrophyInput = {
  clubId: string;
  seasonId: string;
  type: TrophyType;
  wonAt: Date;
};

export type TrophyOffice = ReturnType<typeof buildTrophyOffice>;

export const trophyCatalog: TrophyCatalogItem[] = [
  { assetKey: 'champion-wilaya', category: 'CHAMPIONSHIP', label: 'Champion Wilaya', order: 10, type: 'CHAMPION_WILAYA' },
  { assetKey: 'champion-sector', category: 'CHAMPIONSHIP', label: 'Champion Secteur', order: 20, type: 'CHAMPION_SECTOR' },
  { assetKey: 'champion-regional', category: 'CHAMPIONSHIP', label: 'Champion Régional', order: 30, type: 'CHAMPION_REGIONAL' },
  { assetKey: 'champion-national-3', category: 'CHAMPIONSHIP', label: 'Champion Nationale 3', order: 40, type: 'CHAMPION_NATIONAL_3' },
  { assetKey: 'champion-national-2', category: 'CHAMPIONSHIP', label: 'Champion Nationale 2', order: 50, type: 'CHAMPION_NATIONAL_2' },
  { assetKey: 'champion-national-1', category: 'CHAMPIONSHIP', label: 'Champion Nationale 1', order: 60, type: 'CHAMPION_NATIONAL_1' },
  { assetKey: 'cup-wilaya', category: 'CUP', label: 'Coupe Wilaya', order: 110, type: 'CUP_WILAYA' },
  { assetKey: 'cup-regional', category: 'CUP', label: 'Coupe Régionale', order: 120, type: 'CUP_REGIONAL' },
  { assetKey: 'cup-centre', category: 'CUP', label: 'Coupe Centre', order: 130, type: 'CUP_CENTRE' },
  { assetKey: 'cup-east', category: 'CUP', label: 'Coupe Est', order: 140, type: 'CUP_EAST' },
  { assetKey: 'cup-west', category: 'CUP', label: 'Coupe Ouest', order: 150, type: 'CUP_WEST' },
  { assetKey: 'cup-south', category: 'CUP', label: 'Coupe Sud', order: 160, type: 'CUP_SOUTH' },
  { assetKey: 'cup-algeria', category: 'CUP', label: "Coupe d'Algérie", order: 170, type: 'CUP_ALGERIA' },
];

const trophyByType = new Map(trophyCatalog.map((item) => [item.type, item]));
const sectorCupTrophyTypes = new Set<TrophyType>(['CUP_CENTRE', 'CUP_EAST', 'CUP_NORTH', 'CUP_SOUTH', 'CUP_WEST']);
const trophyCupZoneDefinitions: Array<[TrophyCupZone, string[]]> = [
    ['CENTRE', ['Alger', 'Blida', 'Boumerdès', 'Tipaza', 'Médéa', 'Bouira', 'Tizi Ouzou', 'Béjaïa', 'Chlef', 'Aïn Defla']],
    ['EST', ['Sétif', 'Constantine', 'Annaba', 'Batna', 'Jijel', 'Skikda', 'Guelma', 'Souk Ahras', 'Oum El Bouaghi', 'Khenchela', 'Tébessa', 'Mila', 'Bordj Bou Arréridj', 'M’Sila', 'Biskra', 'El Tarf']],
    ['OUEST', ['Oran', 'Tlemcen', 'Sidi Bel Abbès', 'Mostaganem', 'Mascara', 'Relizane', 'Aïn Témouchent', 'Saïda', 'Tiaret', 'Tissemsilt']],
    ['SUD', ['Adrar', 'Béchar', 'Béni Abbès', 'Bordj Badji Mokhtar', 'Djanet', 'Djelfa', 'El Bayadh', 'El Meniaa', 'El M’Ghair', 'El Oued', 'Ghardaïa', 'Illizi', 'In Guezzam', 'In Salah', 'Laghouat', 'Naâma', 'Ouargla', 'Ouled Djellal', 'Tamanrasset', 'Timimoun', 'Tindouf', 'Touggourt']],
];
const trophyCupZonesByWilayaName = new Map<string, TrophyCupZone>(
  trophyCupZoneDefinitions.flatMap(([zone, wilayas]) =>
    wilayas.map((wilaya): [string, TrophyCupZone] => [normalizeGeographicName(wilaya), zone]),
  ),
);

export class TrophyService {
  constructor(private readonly repository: TrophyRepository) {}

  async getMyClubTrophies(userId: string) {
    const club = await this.repository.findClubByOwnerId(userId);
    if (!club) {
      throw new AppError('Aucun club trouvé pour afficher le palmarès.', 404, 'CLUB_NOT_FOUND');
    }

    const records = await this.repository.listClubTrophies(club.id);
    return buildTrophyOffice({ club, records });
  }

  recordClubTrophy(input: RecordClubTrophyInput) {
    return this.repository.recordClubTrophy(input);
  }
}

export function buildTrophyOffice(input: {
  club: TrophyClub;
  records: ClubTrophyRecord[];
}) {
  const clubCupZone = resolveTrophyCupZone(input.club);
  const countByType = new Map<TrophyType, number>();
  for (const record of input.records) {
    const visibleType = normalizeVisibleTrophyType(record.type);
    if (!isVisibleTrophyTypeForClub(visibleType, clubCupZone)) {
      continue;
    }
    countByType.set(visibleType, (countByType.get(visibleType) ?? 0) + 1);
  }

  const trophies = trophyCatalog
    .filter((item) => isVisibleTrophyTypeForClub(item.type, clubCupZone))
    .map((item) => ({
      ...item,
      count: countByType.get(item.type) ?? 0,
    }));
  const totals = trophies.reduce(
    (accumulator, item) => ({
      all: accumulator.all + item.count,
      championships: accumulator.championships + (item.category === 'CHAMPIONSHIP' ? item.count : 0),
      cups: accumulator.cups + (item.category === 'CUP' ? item.count : 0),
    }),
    { all: 0, championships: 0, cups: 0 },
  );
  const recent = input.records
    .slice()
    .sort((left, right) => right.wonAt.getTime() - left.wonAt.getTime())
    .filter((record) => isVisibleTrophyTypeForClub(normalizeVisibleTrophyType(record.type), clubCupZone))
    .slice(0, 8)
    .map((record) => {
      const visibleType = normalizeVisibleTrophyType(record.type);
      const trophy = trophyByType.get(visibleType);
      const title = trophy?.label ?? record.type;

      return {
        detail: `${title} - ${record.season.name}`,
        id: record.id,
        seasonName: record.season.name,
        title,
        type: visibleType,
        wonAt: record.wonAt.toISOString(),
      };
    });

  return {
    club: input.club,
    recent,
    totals,
    trophies,
  };
}

export function resolveChampionshipTrophyType(level: DivisionLevelCode): TrophyType | null {
  switch (level) {
    case 'D1':
    case 'D2':
      return null;
    case 'NATIONAL1':
      return 'CHAMPION_NATIONAL_1';
    case 'NATIONAL2':
      return 'CHAMPION_NATIONAL_2';
    case 'NATIONAL3':
      return 'CHAMPION_NATIONAL_3';
    case 'REGIONAL':
      return 'CHAMPION_REGIONAL';
    case 'SECTOR':
      return 'CHAMPION_SECTOR';
    case 'WILAYA':
      return 'CHAMPION_WILAYA';
  }
}

export function resolveCupTrophyType(
  competitionType: TrophyCompetitionType,
  context: TrophyCupContext | TrophySector | null | undefined,
): TrophyType {
  if (competitionType === 'ALGERIA_CUP') return 'CUP_ALGERIA';
  if (competitionType === 'REGIONAL_CUP') return 'CUP_REGIONAL';
  if (competitionType === 'WILAYA_CUP') return 'CUP_WILAYA';

  return toSectorCupTrophyType(resolveTrophyCupZone(context));
}

export function resolveTrophyCupZone(context: TrophyCupContext | TrophySector | null | undefined): TrophyCupZone {
  if (typeof context === 'string') {
    return context === 'NORD' ? 'CENTRE' : context;
  }

  const wilayaName = context?.wilayaName ? normalizeGeographicName(context.wilayaName) : null;
  if (wilayaName) {
    const zone = trophyCupZonesByWilayaName.get(wilayaName);
    if (zone) {
      return zone;
    }
  }

  if (context?.sector) {
    return context.sector === 'NORD' ? 'CENTRE' : context.sector;
  }

  const regionName = context?.regionName ? normalizeGeographicName(context.regionName) : '';
  if (regionName.includes('ouest')) return 'OUEST';
  if (regionName.includes('sud')) return 'SUD';
  if (regionName.includes('est')) return 'EST';

  return 'CENTRE';
}

function toSectorCupTrophyType(zone: TrophyCupZone): TrophyType {
  if (zone === 'EST') return 'CUP_EAST';
  if (zone === 'OUEST') return 'CUP_WEST';
  if (zone === 'SUD') return 'CUP_SOUTH';
  return 'CUP_CENTRE';
}

function normalizeVisibleTrophyType(type: TrophyType): TrophyType {
  return type === 'CUP_NORTH' ? 'CUP_CENTRE' : type;
}

function isVisibleTrophyTypeForClub(type: TrophyType, clubCupZone: TrophyCupZone) {
  if (!sectorCupTrophyTypes.has(type)) {
    return true;
  }

  return type === toSectorCupTrophyType(clubCupZone);
}

function normalizeGeographicName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}
