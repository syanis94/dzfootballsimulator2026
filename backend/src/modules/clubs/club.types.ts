export type Club = {
  awayKitId: string;
  city: string;
  createdAt: Date;
  crestId: string;
  homeKitId: string;
  id: string;
  name: string;
  ownerId: string | null;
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
