import {
  algeriaRegions,
  algeriaWilayas,
  botClubTemplates,
  slugify,
  type SectorCode,
} from './algeria-data.js';

export type SeedRegion = {
  name: string;
  sector: SectorCode;
  slug: string;
};

export type SeedWilaya = {
  code: string;
  name: string;
  regionName: string;
  sector: SectorCode;
};

export type SeedCity = {
  name: string;
  slug: string;
  wilayaCode: string;
};

export type SeedSeason = {
  code: string;
  endsAt: Date;
  isActive: boolean;
  name: string;
  startsAt: Date;
};

export type SeedLeagueLevel = {
  budgetMultiplier: number;
  code: string;
  genMax: number;
  genMin: number;
  level: 'NATIONAL1' | 'NATIONAL2' | 'NATIONAL3' | 'REGIONAL' | 'SECTOR' | 'WILAYA';
  name: string;
  salaryMultiplier: number;
  type: 'NATIONAL' | 'REGIONAL' | 'SECTOR' | 'WILAYA';
};

export type SeedDivisionGroup = {
  code: string;
  groupNumber: number;
  level: SeedLeagueLevel['level'];
  leagueLevelCode: string;
  maxClubs: number;
  name: string;
  regionName?: string;
  seasonCode: string;
  sector?: SectorCode;
  wilayaCode?: string;
};

export type SeedBotClubProfile = {
  city: string;
  divisionCode: string;
  managerName: string;
  name: string;
  slug: string;
  stadiumName: string;
  ultrasName: string;
  wilaya: string;
};

const ALGERIAN_MANAGER_NAMES = [
  'Mourad Bensalem',
  'Karim Ait Yahia',
  'Sofiane Belkacem',
  'Yacine Bouzid',
  'Abdelkader Benali',
  'Nabil Boudiaf',
  'Rachid Meziane',
  'Farid Haddouche',
  'Kamel Benmessaoud',
  'Samir Ouali',
  'Hichem Bentaleb',
  'Djamel Saadi',
  'Amar Boulahya',
  'Youcef Benkhelifa',
  'Ilyes Rahmouni',
  'Aymen Benaissa',
  'Bilal Zemmouri',
  'Fawzi Djeradi',
  'Hocine Ait Saada',
  'Nassim Boumediene',
  'Walid Mansouri',
  'Reda Bensalah',
  'Tarik Bougherra',
  'Abdelhafid Kaci',
  'Lahcene Bouchama',
  'Nadir Benyamina',
  'Adel Cherifi',
  'Brahim Benaouda',
  'Farès Kermiche',
  'Malik Bensmail',
  'Lamine Bouziane',
  'Ismaïl Benslimane',
  'Riad Bencherif',
  'Mehdi Boudjemaa',
  'Said Bentria',
  'Tarek Bensadok',
  'Anis Benhamou',
  'Karim Madani',
  'Lotfi Benseghir',
  'Abdelghani Hamdi',
];

const TUNISIAN_MANAGER_NAMES = [
  'Kais Jebali',
  'Nabil Trabelsi',
  'Hatem Ben Salah',
  'Sami Gharbi',
  'Maher Chebbi',
  'Anis Bouazizi',
  'Fakhreddine Mzali',
  'Skander Ben Youssef',
  'Mourad Chaabane',
  'Walid Dridi',
  'Aymen Kefi',
  'Zied Ben Amor',
  'Tarek Baccouche',
  'Sofiane Letaief',
  'Hamza Khelifi',
  'Yassine Ben Romdhane',
  'Seifeddine Ayari',
  'Chokri Hamdi',
  'Ridha Mansouri',
  'Moez Chermiti',
  'Fares Ben Salem',
  'Oussama Bouguerra',
  'Houssem Jaziri',
  'Malek Khadhraoui',
  'Lotfi Ben Hmida',
  'Nizar Laabidi',
  'Bilel Rekik',
  'Adel Guesmi',
  'Hichem Dhaouadi',
  'Imed Ben Ali',
  'Rami Jouini',
  'Karim Bousnina',
  'Haythem Sahli',
  'Salah Ben Mbarek',
  'Wassim Ferjani',
  'Mehdi Ben Hassine',
  'Amin Cherni',
  'Sabri Ben Othman',
  'Khaled Toumi',
  'Fathi Ben Khalifa',
];

const MOROCCAN_MANAGER_NAMES = [
  'Youssef El Amrani',
  'Mehdi Benjelloun',
  'Rachid Alaoui',
  'Hamza Bennis',
  'Abdelilah El Fassi',
  'Karim Bennani',
  'Nabil Tazi',
  'Hicham El Idrissi',
  'Achraf Berrada',
  'Othmane Lahlou',
  'Yassine Belkadi',
  'Soufiane Amrani',
  'Tarik El Mansouri',
  'Mourad Zerhouni',
  'Anas Bouziane',
  'Reda Chraibi',
  'Bilal El Khatib',
  'Zakaria Ait Lahcen',
  'Saad Benkirane',
  'Adil El Ouazzani',
  'Ismail El Khouribgi',
  'Walid Bekkali',
  'Omar Lamrani',
  'Rida El Harrak',
  'Ayoub El Majdoub',
  'Amine Bousfiha',
  'Houssine El Glaoui',
  'Abdessamad Benabbou',
  'Nizar Amrabet',
  'Fouad Berrabeh',
  'Samir El Mernissi',
  'Khalil Bennouna',
  'Jawad Lazrak',
  'Fayçal Belmahi',
  'Marouane El Yousfi',
  'Younes Ait Baha',
  'Driss Bouanani',
  'Hamid El Haddadi',
  'Mouad Lemski',
  'Sami El Mansouri',
];

const MAGHREBI_MANAGER_NAME_POOLS = [
  ALGERIAN_MANAGER_NAMES,
  TUNISIAN_MANAGER_NAMES,
  MOROCCAN_MANAGER_NAMES,
] as const;

export function resolveBotManagerName(index: number) {
  const normalizedIndex = Math.abs(index);
  const countryPool = MAGHREBI_MANAGER_NAME_POOLS[normalizedIndex % MAGHREBI_MANAGER_NAME_POOLS.length];
  const nationalIndex = Math.floor(normalizedIndex / MAGHREBI_MANAGER_NAME_POOLS.length) % countryPool.length;

  return countryPool[nationalIndex];
}

export type FootballCoreSeedPlan = {
  botClubs: SeedBotClubProfile[];
  cities: SeedCity[];
  divisions: SeedDivisionGroup[];
  leagueLevels: SeedLeagueLevel[];
  regions: SeedRegion[];
  season: SeedSeason;
  seedKey: string;
  wilayas: SeedWilaya[];
};

export function buildFootballCoreSeed(seedKey = 'dz-core-v2'): FootballCoreSeedPlan {
  const season: SeedSeason = {
    code: 'season-2026',
    name: 'Saison 2026',
    startsAt: new Date('2026-05-06T19:00:00.000Z'),
    endsAt: new Date('2026-06-17T22:59:59.000Z'),
    isActive: true,
  };
  const divisions = algeriaWilayas.map((wilaya): SeedDivisionGroup => ({
    code: buildWilayaDivisionCode(wilaya.code, season.code, 1),
    groupNumber: 1,
    level: 'WILAYA',
    leagueLevelCode: 'ligue-wilaya',
    maxClubs: 15,
    name: `Ligue Wilaya ${wilaya.name} — Groupe 1`,
    regionName: wilaya.regionName,
    seasonCode: season.code,
    sector: wilaya.sector,
    wilayaCode: wilaya.code,
  }));
  const divisionByWilaya = new Map(divisions.map((division) => [division.wilayaCode, division]));

  return {
    seedKey,
    season,
    leagueLevels: buildLeagueLevels(),
    regions: algeriaRegions.map((region) => ({
      name: region.name,
      sector: region.sector,
      slug: region.slug,
    })),
    wilayas: algeriaWilayas.map(({ code, name, regionName, sector }) => ({
      code,
      name,
      regionName,
      sector,
    })),
    cities: algeriaWilayas.flatMap((wilaya) =>
      wilaya.cities.map((city) => ({
        name: city,
        slug: `${wilaya.code}-${slugify(city)}`,
        wilayaCode: wilaya.code,
      })),
    ),
    divisions,
    botClubs: botClubTemplates.map((botClub, index) => {
      const wilaya = algeriaWilayas.find((candidate) => candidate.name === botClub.wilaya);
      if (!wilaya) {
        throw new Error(`Unknown bot wilaya ${botClub.wilaya}`);
      }
      const division = divisionByWilaya.get(wilaya.code);
      if (!division) {
        throw new Error(`Missing wilaya division for ${botClub.wilaya}`);
      }

      return {
        ...botClub,
        divisionCode: division.code,
        managerName: resolveBotManagerName(index),
      };
    }),
  };
}

export function buildWilayaDivisionCode(wilayaCode: string, seasonCode: string, groupNumber: number) {
  const seasonYear = seasonCode.match(/\d{4}/)?.[0] ?? seasonCode;
  return `lw-${wilayaCode}-${seasonYear}-g${groupNumber}`;
}

function buildLeagueLevels(): SeedLeagueLevel[] {
  return [
    {
      budgetMultiplier: 1,
      code: 'ligue-wilaya',
      genMax: 60,
      genMin: 45,
      level: 'WILAYA',
      name: 'Ligue Wilaya',
      salaryMultiplier: 1,
      type: 'WILAYA',
    },
    {
      budgetMultiplier: 1.4,
      code: 'ligue-regionale',
      genMax: 65,
      genMin: 55,
      level: 'REGIONAL',
      name: 'Ligue Régionale',
      salaryMultiplier: 1.35,
      type: 'REGIONAL',
    },
    {
      budgetMultiplier: 1.9,
      code: 'ligue-secteur',
      genMax: 70,
      genMin: 60,
      level: 'SECTOR',
      name: 'Ligue Secteur',
      salaryMultiplier: 1.8,
      type: 'SECTOR',
    },
    {
      budgetMultiplier: 2.6,
      code: 'ligue-nationale-3',
      genMax: 75,
      genMin: 65,
      level: 'NATIONAL3',
      name: 'Ligue Nationale 3',
      salaryMultiplier: 2.5,
      type: 'NATIONAL',
    },
    {
      budgetMultiplier: 3.4,
      code: 'ligue-nationale-2',
      genMax: 80,
      genMin: 70,
      level: 'NATIONAL2',
      name: 'Ligue Nationale 2',
      salaryMultiplier: 3.4,
      type: 'NATIONAL',
    },
    {
      budgetMultiplier: 5,
      code: 'ligue-nationale-1',
      genMax: 88,
      genMin: 75,
      level: 'NATIONAL1',
      name: 'Ligue Nationale 1',
      salaryMultiplier: 5,
      type: 'NATIONAL',
    },
  ];
}
