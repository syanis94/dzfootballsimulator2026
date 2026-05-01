import { algeriaCitySourceWilayas } from './algeria-cities-source.js';

export type SectorCode = 'EST' | 'NORD' | 'OUEST' | 'SUD';

export type AlgeriaWilayaSeed = {
  cities: string[];
  code: string;
  name: string;
  regionName: string;
  sector: SectorCode;
};

export type AlgeriaRegionSeed = {
  name: string;
  sector: SectorCode;
  slug: string;
  wilayas: string[];
};

export type BotClubTemplate = {
  city: string;
  name: string;
  slug: string;
  stadiumName: string;
  ultrasName: string;
  wilaya: string;
};

type RegionDefinition = {
  name: string;
  sector: SectorCode;
  wilayas: Array<{
    cities?: string[];
    code: string;
    name: string;
  }>;
};

const regionDefinitions: RegionDefinition[] = [
  {
    name: 'Nord-Centre',
    sector: 'NORD',
    wilayas: [
      { code: '16', name: 'Alger', cities: ['Bab Ezzouar', 'Hussein Dey', 'Kouba', 'El Harrach'] },
      { code: '09', name: 'Blida', cities: ['Boufarik', 'Mouzaïa', 'El Affroun', 'Ouled Yaïch'] },
      { code: '42', name: 'Tipaza', cities: ['Cherchell', 'Koléa', 'Hadjout', 'Gouraya'] },
      { code: '35', name: 'Boumerdès', cities: ['Bordj Menaïel', 'Dellys', 'Boudouaou', 'Khemis El Khechna'] },
      { code: '26', name: 'Médéa', cities: ['Berrouaghia', 'Ksar El Boukhari', 'Tablat', 'Aïn Boucif'] },
    ],
  },
  {
    name: 'Kabylie-Centre',
    sector: 'NORD',
    wilayas: [
      { code: '15', name: 'Tizi Ouzou', cities: ['Azazga', 'Draâ Ben Khedda', 'Boghni', 'Aïn El Hammam'] },
      { code: '06', name: 'Béjaïa', cities: ['Akbou', 'Amizour', 'Tichy', 'Sidi Aïch'] },
      { code: '10', name: 'Bouira', cities: ['Lakhdaria', 'Sour El Ghozlane', 'Aïn Bessem', 'M’Chedallah'] },
      { code: '34', name: 'Bordj Bou Arréridj', cities: ['Ras El Oued', 'Mansourah', 'El Achir', 'Medjana'] },
      { code: '28', name: 'M’Sila', cities: ['Boussaâda', 'Sidi Aïssa', 'Aïn El Hadjel', 'Magra'] },
    ],
  },
  {
    name: 'Nord-Est Littoral',
    sector: 'NORD',
    wilayas: [
      { code: '18', name: 'Jijel', cities: ['Taher', 'El Milia', 'Chekfa', 'Ziama Mansouriah'] },
      { code: '21', name: 'Skikda', cities: ['Collo', 'Azzaba', 'El Harrouch', 'Tamalous'] },
      { code: '23', name: 'Annaba', cities: ['El Bouni', 'Seraïdi', 'Berrahal', 'Aïn Berda'] },
      { code: '36', name: 'El Tarf', cities: ['El Kala', 'Dréan', 'Besbes', 'Bouteldja'] },
      { code: '24', name: 'Guelma', cities: ['Oued Zenati', 'Boumahra Ahmed', 'Héliopolis', 'Hammam Debagh'] },
    ],
  },
  {
    name: 'Hauts Plateaux Est',
    sector: 'EST',
    wilayas: [
      { code: '19', name: 'Sétif', cities: ['El Eulma', 'Aïn Arnat', 'Bougaâ', 'Aïn Oulmene'] },
      { code: '25', name: 'Constantine', cities: ['El Khroub', 'Aïn Smara', 'Didouche Mourad', 'Zighoud Youcef'] },
      { code: '43', name: 'Mila', cities: ['Chelghoum Laïd', 'Tadjenanet', 'Ferdjioua', 'Grarem Gouga'] },
      { code: '05', name: 'Batna', cities: ['Barika', 'Merouana', 'Arris', 'Aïn Touta'] },
      { code: '04', name: 'Oum El Bouaghi', cities: ['Aïn Beïda', 'Aïn M’lila', 'Meskiana', 'Sigus'] },
    ],
  },
  {
    name: 'Aurès-Nememcha',
    sector: 'EST',
    wilayas: [
      { code: '40', name: 'Khenchela', cities: ['Kaïs', 'Chechar', 'El Hamma', 'Babar'] },
      { code: '12', name: 'Tébessa', cities: ['Bir El Ater', 'Cheria', 'El Aouinet', 'Ouenza'] },
      { code: '41', name: 'Souk Ahras', cities: ['Sedrata', 'M’daourouch', 'Taoura', 'Mechroha'] },
      { code: '07', name: 'Biskra', cities: ['Tolga', 'Sidi Okba', 'El Kantara', 'Zeribet El Oued'] },
      { code: '51', name: 'Ouled Djellal', cities: ['Sidi Khaled', 'Doucen', 'Ras El Miad', 'Besbes'] },
    ],
  },
  {
    name: 'Est-Sud',
    sector: 'EST',
    wilayas: [
      { code: '39', name: 'El Oued', cities: ['Guemar', 'Debila', 'Robbah', 'Reguiba'] },
      { code: '55', name: 'Touggourt', cities: ['Temacine', 'Nezla', 'Megarine', 'Taibet'] },
      { code: '30', name: 'Ouargla', cities: ['Hassi Messaoud', 'N’Goussa', 'Rouissat', 'Sidi Khouiled'] },
      { code: '57', name: 'El M’Ghair', cities: ['Djamaa', 'Sidi Amrane', 'Still', 'Oum Touyour'] },
      { code: '58', name: 'El Meniaa', cities: ['Hassi Gara', 'Hassi Fehal', 'Mansoura', 'El Meniaa Centre'] },
    ],
  },
  {
    name: 'Nord-Ouest',
    sector: 'OUEST',
    wilayas: [
      { code: '31', name: 'Oran', cities: ['Es Senia', 'Bir El Djir', 'Arzew', 'Aïn El Turk'] },
      { code: '27', name: 'Mostaganem', cities: ['Aïn Tedles', 'Hassi Mamèche', 'Sidi Ali', 'Mesra'] },
      { code: '48', name: 'Relizane', cities: ['Oued Rhiou', 'Mazouna', 'Yellel', 'Zemmoura'] },
      { code: '29', name: 'Mascara', cities: ['Sig', 'Mohammadia', 'Tighennif', 'Ghriss'] },
      { code: '46', name: 'Aïn Témouchent', cities: ['Béni Saf', 'El Malah', 'Hammam Bou Hadjar', 'Aïn Kihal'] },
    ],
  },
  {
    name: 'Ouest Intérieur',
    sector: 'OUEST',
    wilayas: [
      { code: '13', name: 'Tlemcen', cities: ['Maghnia', 'Remchi', 'Ghazaouet', 'Hennaya'] },
      { code: '22', name: 'Sidi Bel Abbès', cities: ['Télagh', 'Sfisef', 'Ben Badis', 'Ras El Ma'] },
      { code: '20', name: 'Saïda', cities: ['Aïn El Hadjar', 'Youb', 'Hassasna', 'Ouled Khaled'] },
      { code: '14', name: 'Tiaret', cities: ['Frenda', 'Sougueur', 'Mahdia', 'Ksar Chellala'] },
      { code: '38', name: 'Tissemsilt', cities: ['Theniet El Had', 'Lardjem', 'Bordj Bounaama', 'Khemisti'] },
    ],
  },
  {
    name: 'Chélif-Dahra',
    sector: 'OUEST',
    wilayas: [
      { code: '02', name: 'Chlef', cities: ['Ténès', 'Oued Fodda', 'Bou Kadir', 'El Karimia'] },
      { code: '44', name: 'Aïn Defla', cities: ['Khemis Miliana', 'Miliana', 'El Attaf', 'Rouina'] },
      { code: '17', name: 'Djelfa', cities: ['Aïn Oussera', 'Messaad', 'Hassi Bahbah', 'Dar Chioukh'] },
      { code: '03', name: 'Laghouat', cities: ['Aflou', 'Hassi R’mel', 'Ksar El Hirane', 'Brida'] },
      { code: '45', name: 'Naâma', cities: ['Mécheria', 'Aïn Sefra', 'Sfissifa', 'Asla'] },
    ],
  },
  {
    name: 'Sud-Ouest',
    sector: 'SUD',
    wilayas: [
      { code: '08', name: 'Béchar', cities: ['Kenadsa', 'Abadla', 'Taghit', 'Lahmar'] },
      { code: '52', name: 'Béni Abbès', cities: ['Igli', 'Kerzaz', 'Tabelbala', 'El Ouata'] },
      { code: '32', name: 'El Bayadh', cities: ['Bougtob', 'Brezina', 'Rogassa', 'El Abiodh Sidi Cheikh'] },
      { code: '49', name: 'Timimoun', cities: ['Charouine', 'Aougrout', 'Tinerkouk', 'Ouled Saïd'] },
      { code: '01', name: 'Adrar', cities: ['Reggane', 'Aoulef', 'Zaouiet Kounta', 'Tsabit'] },
    ],
  },
  {
    name: 'Grand Sud',
    sector: 'SUD',
    wilayas: [
      { code: '47', name: 'Ghardaïa', cities: ['Berriane', 'Metlili', 'El Guerrara', 'Bounoura'] },
      { code: '53', name: 'In Salah', cities: ['Foggaret Ezzaouia', 'In Ghar', 'Hassi Lahdjar', 'In Salah Centre'] },
      { code: '11', name: 'Tamanrasset', cities: ['Abalessa', 'Idles', 'Tazrouk', 'In Amguel'] },
      { code: '54', name: 'In Guezzam', cities: ['Tin Zaouatine', 'In Guezzam Centre', 'Tiririne', 'Tahifet'] },
      { code: '50', name: 'Bordj Badji Mokhtar', cities: ['Timiaouine', 'Bordj Centre', 'Moulay Lahcene', 'Tanezrouft'] },
    ],
  },
  {
    name: 'Sud-Est',
    sector: 'SUD',
    wilayas: [
      { code: '33', name: 'Illizi', cities: ['In Amenas', 'Debdeb', 'Bordj Omar Driss', 'Illizi Centre'] },
      { code: '56', name: 'Djanet', cities: ['Bordj El Haouas', 'Djanet Centre', 'Iherir', 'Tassili'] },
      { code: '37', name: 'Tindouf', cities: ['Oum El Assel', 'Hassi Mounir', 'Tindouf Centre', 'Gara Djebilet'] },
    ],
  },
];

const citySourceByWilayaCode = new Map(
  algeriaCitySourceWilayas.map((wilaya) => [wilaya.code, wilaya]),
);

export const algeriaRegions: AlgeriaRegionSeed[] = regionDefinitions.map((region) => ({
  name: region.name,
  sector: region.sector,
  slug: slugify(region.name),
  wilayas: region.wilayas.map((wilaya) => resolveWilayaSeed(wilaya).name),
}));

export const algeriaWilayas: AlgeriaWilayaSeed[] = regionDefinitions.flatMap((region) =>
  region.wilayas.map((wilaya) => {
    const resolvedWilaya = resolveWilayaSeed(wilaya);
    return {
      cities: resolvedWilaya.cities,
      code: resolvedWilaya.code,
      name: resolvedWilaya.name,
      regionName: region.name,
      sector: region.sector,
    };
  }),
);

const botNamePrefixes = [
  'USM',
  'CRB',
  'MC',
  'JS',
  'ES',
  'IRB',
  'NRB',
  'WA',
  'MB',
  'OM',
  'HB',
  'AS',
  'RC',
  'SC',
  'WR',
];

export function buildBotClubTemplates(): BotClubTemplate[] {
  return algeriaWilayas.flatMap((wilaya) =>
    botNamePrefixes.map((prefix, index) => {
      const city = wilaya.cities[index % wilaya.cities.length] ?? wilaya.name;
      const name = formatBotClubName(prefix, city, wilaya.name);
      return {
        city,
        name,
        slug: `bot-${wilaya.code}-${index + 1}-${slugify(name)}`,
        stadiumName: `Stade ${city}`,
        ultrasName: `Ultras ${city}`,
        wilaya: wilaya.name,
      };
    }),
  );
}

export const botClubTemplates = buildBotClubTemplates();

function formatBotClubName(prefix: string, city: string, wilayaName: string) {
  return `${prefix} ${city === wilayaName ? wilayaName : city}`;
}

function buildFallbackCities(wilayaName: string) {
  return [wilayaName, `${wilayaName} Centre`, `${wilayaName} Est`, `${wilayaName} Sud`];
}

function resolveWilayaSeed(wilaya: RegionDefinition['wilayas'][number]) {
  const sourceWilaya = citySourceByWilayaCode.get(wilaya.code);
  return {
    cities: sourceWilaya?.cities ?? wilaya.cities ?? buildFallbackCities(wilaya.name),
    code: wilaya.code,
    name: sourceWilaya?.name ?? wilaya.name,
  };
}

export function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
