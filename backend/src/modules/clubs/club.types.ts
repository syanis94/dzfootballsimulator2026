export type Club = {
  awayKitId: string;
  city: string;
  createdAt: Date;
  crestId: string;
  divisionId: string | null;
  homeKitId: string;
  id: string;
  kind: 'BOT' | 'HUMAN';
  name: string;
  needsInterview: boolean;
  ownerId: string | null;
  previousBotName: string | null;
  regionName: string | null;
  sector: 'EST' | 'NORD' | 'OUEST' | 'SUD' | null;
  squadAverageOverall: number;
  stadiumName: string;
  teamOverall: number;
  ultrasName: string;
  updatedAt: Date;
  wilaya: string;
};

export type CreateClubInput = {
  awayKitId: string;
  city: string;
  crestId: string;
  homeKitId: string;
  name: string;
  stadiumName: string;
  ultrasName: string;
  wilaya: string;
};

export type PublicClub = Omit<Club, 'createdAt' | 'ownerId' | 'updatedAt'>;

export type ClubRepository = {
  createForUser: (userId: string, input: CreateClubInput) => Promise<Club>;
  findByOwnerId: (userId: string) => Promise<Club | null>;
};
