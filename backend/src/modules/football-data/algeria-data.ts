export type AlgeriaWilayaSeed = {
  cities: string[];
  code: string;
  name: string;
};

export type BotClubTemplate = {
  city: string;
  name: string;
  slug: string;
  stadiumName: string;
  ultrasName: string;
  wilaya: string;
};

export const algeriaWilayas: AlgeriaWilayaSeed[] = [
  {
    code: '16',
    name: 'Alger',
    cities: ['Bab Ezzouar', 'Hussein Dey', 'Kouba', 'El Harrach'],
  },
  {
    code: '31',
    name: 'Oran',
    cities: ['Es Senia', 'Bir El Djir', 'Arzew', 'Ain El Turk'],
  },
  {
    code: '25',
    name: 'Constantine',
    cities: ['El Khroub', 'Ain Smara', 'Didouche Mourad', 'Zighoud Youcef'],
  },
  {
    code: '23',
    name: 'Annaba',
    cities: ['El Bouni', 'Seraidi', 'Berrahal', 'Ain Berda'],
  },
  {
    code: '09',
    name: 'Blida',
    cities: ['Boufarik', 'Mouzaia', 'El Affroun', 'Ouled Yaich'],
  },
  {
    code: '19',
    name: 'Setif',
    cities: ['El Eulma', 'Ain Arnat', 'Bougaa', 'Ain Oulmene'],
  },
  {
    code: '15',
    name: 'Tizi Ouzou',
    cities: ['Azazga', 'Draa Ben Khedda', 'Boghni', 'Ain El Hammam'],
  },
  {
    code: '06',
    name: 'Bejaia',
    cities: ['Akbou', 'Amizour', 'Tichy', 'Sidi Aich'],
  },
  {
    code: '13',
    name: 'Tlemcen',
    cities: ['Maghnia', 'Remchi', 'Ghazaouet', 'Hennaya'],
  },
  {
    code: '05',
    name: 'Batna',
    cities: ['Barika', 'Merouana', 'Arris', 'Ain Touta'],
  },
];

export const botClubTemplates: BotClubTemplate[] = [
  {
    slug: 'bot-usm-casbah',
    name: 'USM Casbah',
    stadiumName: 'Stade de la Casbah',
    ultrasName: 'Ouled Casbah',
    wilaya: 'Alger',
    city: 'Bab Ezzouar',
  },
  {
    slug: 'bot-etoile-hussein-dey',
    name: 'Etoile Hussein Dey',
    stadiumName: 'Stade El Bahia',
    ultrasName: 'Rouge et Noir',
    wilaya: 'Alger',
    city: 'Hussein Dey',
  },
  {
    slug: 'bot-raed-kouba',
    name: 'Raed Kouba',
    stadiumName: 'Stade des Hauteurs',
    ultrasName: 'Kouba Verde',
    wilaya: 'Alger',
    city: 'Kouba',
  },
  {
    slug: 'bot-mouloudia-el-harrach',
    name: 'Mouloudia El Harrach',
    stadiumName: 'Stade Oued Smar',
    ultrasName: 'Harrach Boys',
    wilaya: 'Alger',
    city: 'El Harrach',
  },
  {
    slug: 'bot-olympique-es-senia',
    name: 'Olympique Es Senia',
    stadiumName: 'Stade Aeroport',
    ultrasName: 'Senia Crew',
    wilaya: 'Oran',
    city: 'Es Senia',
  },
  {
    slug: 'bot-croissant-bir-el-djir',
    name: 'Croissant Bir El Djir',
    stadiumName: 'Stade Mediterranee',
    ultrasName: 'Blue Coast',
    wilaya: 'Oran',
    city: 'Bir El Djir',
  },
  {
    slug: 'bot-port-arzew',
    name: 'Port Arzew',
    stadiumName: 'Stade du Port',
    ultrasName: 'Marins DZ',
    wilaya: 'Oran',
    city: 'Arzew',
  },
  {
    slug: 'bot-ain-el-turk-athletic',
    name: 'Ain El Turk Athletic',
    stadiumName: 'Stade Corniche',
    ultrasName: 'Turk Armada',
    wilaya: 'Oran',
    city: 'Ain El Turk',
  },
  {
    slug: 'bot-khroub-united',
    name: 'Khroub United',
    stadiumName: 'Stade El Khroub',
    ultrasName: 'Numidia Nord',
    wilaya: 'Constantine',
    city: 'El Khroub',
  },
  {
    slug: 'bot-ain-smara-sc',
    name: 'Ain Smara SC',
    stadiumName: 'Stade Smara',
    ultrasName: 'Smara Green',
    wilaya: 'Constantine',
    city: 'Ain Smara',
  },
  {
    slug: 'bot-didouche-mourad',
    name: 'Didouche Mourad FC',
    stadiumName: 'Stade Didouche',
    ultrasName: 'Ponts Suspendus',
    wilaya: 'Constantine',
    city: 'Didouche Mourad',
  },
  {
    slug: 'bot-zighoud-youcef',
    name: 'Zighoud Youcef Club',
    stadiumName: 'Stade Zighoud',
    ultrasName: 'Youcef Ultras',
    wilaya: 'Constantine',
    city: 'Zighoud Youcef',
  },
  {
    slug: 'bot-el-bouni',
    name: 'El Bouni Sport',
    stadiumName: 'Stade Seybouse',
    ultrasName: 'Bouni Boys',
    wilaya: 'Annaba',
    city: 'El Bouni',
  },
  {
    slug: 'bot-seraidi-mountain',
    name: 'Seraidi Mountain',
    stadiumName: 'Stade Edough',
    ultrasName: 'Mountain Green',
    wilaya: 'Annaba',
    city: 'Seraidi',
  },
  {
    slug: 'bot-berrahal-fc',
    name: 'Berrahal FC',
    stadiumName: 'Stade Berrahal',
    ultrasName: 'Berrahal Kop',
    wilaya: 'Annaba',
    city: 'Berrahal',
  },
  {
    slug: 'bot-ain-berda',
    name: 'Ain Berda Club',
    stadiumName: 'Stade Berda',
    ultrasName: 'Berda Nord',
    wilaya: 'Annaba',
    city: 'Ain Berda',
  },
  {
    slug: 'bot-boufarik-aviation',
    name: 'Boufarik Aviation',
    stadiumName: 'Stade Aviation',
    ultrasName: 'Aviation Kop',
    wilaya: 'Blida',
    city: 'Boufarik',
  },
  {
    slug: 'bot-mouzaia-valley',
    name: 'Mouzaia Valley',
    stadiumName: 'Stade Atlas',
    ultrasName: 'Valley Boys',
    wilaya: 'Blida',
    city: 'Mouzaia',
  },
  {
    slug: 'bot-el-affroun',
    name: 'El Affroun AC',
    stadiumName: 'Stade Affroun',
    ultrasName: 'Affroun Verde',
    wilaya: 'Blida',
    city: 'El Affroun',
  },
  {
    slug: 'bot-ouled-yaich',
    name: 'Ouled Yaich Union',
    stadiumName: 'Stade Yaich',
    ultrasName: 'Yaich Lions',
    wilaya: 'Blida',
    city: 'Ouled Yaich',
  },
];
