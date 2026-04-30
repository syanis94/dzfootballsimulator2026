export type ClubChoice = {
  accent: string;
  id: string;
  name: string;
  primary: string;
};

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

export const crestOptions: ClubChoice[] = [
  { id: 'crest-01', name: 'Fennec Vert', primary: '#087C3B', accent: '#F7D64A' },
  { id: 'crest-02', name: 'Casbah Royal', primary: '#0F766E', accent: '#FFFFFF' },
  { id: 'crest-03', name: 'Sahara Star', primary: '#B45309', accent: '#FDE68A' },
  { id: 'crest-04', name: 'Atlas Rouge', primary: '#B91C1C', accent: '#F8FAFC' },
  { id: 'crest-05', name: 'Mediterranee', primary: '#1D4ED8', accent: '#BAE6FD' },
  { id: 'crest-06', name: 'El Bahia', primary: '#7C3AED', accent: '#FACC15' },
  { id: 'crest-07', name: 'Aurès', primary: '#166534', accent: '#FB923C' },
  { id: 'crest-08', name: 'Kabylie Pro', primary: '#15803D', accent: '#EF4444' },
  { id: 'crest-09', name: 'Numidia', primary: '#312E81', accent: '#A7F3D0' },
  { id: 'crest-10', name: 'DZ Elite', primary: '#111827', accent: '#22C55E' },
];

export const homeKitOptions: ClubChoice[] = [
  { id: 'home-01', name: 'Vert DZ', primary: '#087C3B', accent: '#FFFFFF' },
  { id: 'home-02', name: 'Rouge Derby', primary: '#B91C1C', accent: '#FFFFFF' },
  { id: 'home-03', name: 'Bleu Port', primary: '#1D4ED8', accent: '#F8FAFC' },
  { id: 'home-04', name: 'Noir Or', primary: '#111827', accent: '#F7D64A' },
  { id: 'home-05', name: 'Blanc Stade', primary: '#F8FAFC', accent: '#087C3B' },
  { id: 'home-06', name: 'Violet Pro', primary: '#6D28D9', accent: '#FACC15' },
  { id: 'home-07', name: 'Orange Sud', primary: '#EA580C', accent: '#111827' },
  { id: 'home-08', name: 'Ciel Nord', primary: '#0EA5E9', accent: '#FFFFFF' },
  { id: 'home-09', name: 'Grenat', primary: '#881337', accent: '#FDE68A' },
  { id: 'home-10', name: 'Emerald', primary: '#059669', accent: '#022C22' },
];

export const awayKitOptions: ClubChoice[] = [
  { id: 'away-01', name: 'Blanc Fennec', primary: '#F8FAFC', accent: '#087C3B' },
  { id: 'away-02', name: 'Sable', primary: '#FCD34D', accent: '#92400E' },
  { id: 'away-03', name: 'Marine', primary: '#0F172A', accent: '#38BDF8' },
  { id: 'away-04', name: 'Argent', primary: '#CBD5E1', accent: '#111827' },
  { id: 'away-05', name: 'Menthe', primary: '#A7F3D0', accent: '#065F46' },
  { id: 'away-06', name: 'Rouge Clair', primary: '#FCA5A5', accent: '#7F1D1D' },
  { id: 'away-07', name: 'Indigo', primary: '#3730A3', accent: '#E0E7FF' },
  { id: 'away-08', name: 'Citron', primary: '#D9F99D', accent: '#365314' },
  { id: 'away-09', name: 'Graphite', primary: '#374151', accent: '#F9FAFB' },
  { id: 'away-10', name: 'Turquoise', primary: '#14B8A6', accent: '#042F2E' },
];
