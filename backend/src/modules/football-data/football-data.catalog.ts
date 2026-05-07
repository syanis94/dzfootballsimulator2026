import { getClubSetupAssetsCatalog } from '../clubs/club-assets.js';

type CatalogDivisionRecord = {
  code: string;
  name: string;
};

type CatalogWilayaRecord = {
  cities: Array<{
    name: string;
  }>;
  code: string;
  divisions: CatalogDivisionRecord[];
  name: string;
  region: {
    name: string;
  } | null;
  sector: 'EST' | 'NORD' | 'OUEST' | 'SUD' | null;
};

export type WilayaCatalogResponse = ReturnType<typeof toWilayaCatalogResponse>;

export function toWilayaCatalogResponse(wilayas: CatalogWilayaRecord[]) {
  return {
    ...getClubSetupAssetsCatalog(),
    wilayas: wilayas.map((wilaya) => {
      const division = wilaya.divisions[0] ?? null;

      return {
        cities: wilaya.cities.map((city) => city.name),
        code: wilaya.code,
        division: division
          ? {
              code: division.code,
              name: division.name,
            }
          : null,
        name: wilaya.name,
        regionName: wilaya.region?.name ?? null,
        sector: wilaya.sector,
      };
    }),
  };
}
