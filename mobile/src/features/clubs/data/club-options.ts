export type ClubChoice = {
  accent: string;
  id: string;
  name: string;
  primary: string;
  thumbnailUrl?: string | null;
  url?: string | null;
};

const defaultPrimary = '#07121F';
const defaultAccent = '#8DFF1A';

export const wilayaOptions = [
  { name: 'Alger', cities: ['Bab Ezzouar', 'Hussein Dey', 'Kouba', 'El Harrach'] },
  { name: 'Oran', cities: ['Es Senia', 'Bir El Djir', 'Arzew', 'Ain El Turk'] },
  { name: 'Constantine', cities: ['El Khroub', 'Ain Smara', 'Didouche Mourad', 'Zighoud Youcef'] },
  { name: 'Annaba', cities: ['El Bouni', 'Seraidi', 'Berrahal', 'Ain Berda'] },
  { name: 'Blida', cities: ['Boufarik', 'Mouzaia', 'El Affroun', 'Ouled Yaich'] },
  { name: 'Setif', cities: ['El Eulma', 'Ain Arnat', 'Bougaa', 'Ain Oulmene'] },
  { name: 'Tizi Ouzou', cities: ['Azazga', 'Draa Ben Khedda', 'Boghni', 'Ain El Hammam'] },
  { name: 'Bejaia', cities: ['Akbou', 'Amizour', 'Tichy', 'Sidi Aich'] },
  { name: 'Tlemcen', cities: ['Maghnia', 'Remchi', 'Ghazaouet', 'Hennaya'] },
  { name: 'Batna', cities: ['Barika', 'Merouana', 'Arris', 'Ain Touta'] },
];

export const crestOptions: ClubChoice[] = Array.from({ length: 100 }, (_, index) => {
  const number = index + 1;
  return makeChoice(`crest-${pad(number)}`, `Logo ${pad(number)}`);
});

export const homeKitOptions: ClubChoice[] = Array.from({ length: 10 }, (_, index) => {
  const number = index + 1;
  return makeChoice(`home-${pad(number)}`, `Maillot ${pad(number)}`);
});

export const awayKitOptions: ClubChoice[] = Array.from({ length: 10 }, (_, index) => {
  const number = index + 1;
  return makeChoice(`away-${pad(number)}`, `Maillot ${pad(number + 10)}`);
});

function makeChoice(id: string, name: string): ClubChoice {
  return {
    accent: defaultAccent,
    id,
    name,
    primary: defaultPrimary,
    url: null,
  };
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}
