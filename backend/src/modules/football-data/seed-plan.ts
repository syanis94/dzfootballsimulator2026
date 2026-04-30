import { algeriaWilayas, botClubTemplates } from './algeria-data.js';

export type SeedWilaya = {
  code: string;
  name: string;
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

export type SeedDivision = {
  code: string;
  level: 'D1';
  name: string;
  seasonCode: string;
};

export type SeedBotClubProfile = {
  city: string;
  divisionCode: string;
  name: string;
  slug: string;
  stadiumName: string;
  ultrasName: string;
  wilaya: string;
};

export type FootballCoreSeedPlan = {
  botClubs: SeedBotClubProfile[];
  cities: SeedCity[];
  division: SeedDivision;
  season: SeedSeason;
  seedKey: string;
  wilayas: SeedWilaya[];
};

export function buildFootballCoreSeed(seedKey = 'dz-core-v1'): FootballCoreSeedPlan {
  const season: SeedSeason = {
    code: 'season-2026',
    name: 'Saison 2026',
    startsAt: new Date('2026-08-01T00:00:00.000Z'),
    endsAt: new Date('2027-06-30T23:59:59.000Z'),
    isActive: true,
  };
  const division: SeedDivision = {
    code: 'dz-d1-2026',
    level: 'D1',
    name: 'Division DZ 1',
    seasonCode: season.code,
  };

  return {
    seedKey,
    season,
    division,
    wilayas: algeriaWilayas.map(({ code, name }) => ({ code, name })),
    cities: algeriaWilayas.flatMap((wilaya) =>
      wilaya.cities.map((city) => ({
        name: city,
        slug: `${wilaya.code}-${slugify(city)}`,
        wilayaCode: wilaya.code,
      })),
    ),
    botClubs: botClubTemplates.map((botClub) => ({
      ...botClub,
      divisionCode: division.code,
    })),
  };
}

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
