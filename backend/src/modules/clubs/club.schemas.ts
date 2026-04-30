import { z } from 'zod';

export const createClubSchema = z.object({
  awayKitId: z.string().trim().min(1).max(40),
  city: z.string().trim().min(2).max(80),
  crestId: z.string().trim().min(1).max(40),
  homeKitId: z.string().trim().min(1).max(40),
  name: z.string().trim().min(2).max(80),
  stadiumName: z.string().trim().min(2).max(80),
  ultrasName: z.string().trim().min(2).max(80),
  wilaya: z.string().trim().min(2).max(80),
});

export type CreateClubRequest = z.infer<typeof createClubSchema>;
