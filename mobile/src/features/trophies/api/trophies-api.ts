import { z } from 'zod';

import { getJson } from '@/core/network/api-client';

export const trophyTypeSchema = z.enum([
  'CHAMPION_WILAYA',
  'CHAMPION_SECTOR',
  'CHAMPION_REGIONAL',
  'CHAMPION_NATIONAL_3',
  'CHAMPION_NATIONAL_2',
  'CHAMPION_NATIONAL_1',
  'CHAMPION_LIGUE_2',
  'CHAMPION_LIGUE_1',
  'CUP_WILAYA',
  'CUP_REGIONAL',
  'CUP_CENTRE',
  'CUP_EAST',
  'CUP_WEST',
  'CUP_SOUTH',
  'CUP_NORTH',
  'CUP_ALGERIA',
]);

const trophyItemSchema = z.object({
  assetKey: z.string(),
  category: z.enum(['CHAMPIONSHIP', 'CUP']),
  count: z.number(),
  label: z.string(),
  order: z.number(),
  type: trophyTypeSchema,
});

const trophyHistoryItemSchema = z.object({
  detail: z.string(),
  id: z.string(),
  seasonName: z.string(),
  title: z.string(),
  type: trophyTypeSchema,
  wonAt: z.string(),
});

export const trophyOfficeSchema = z.object({
  club: z.object({
    id: z.string(),
    name: z.string(),
    regionName: z.string().nullable().optional(),
    sector: z.enum(['CENTRE', 'EST', 'NORD', 'OUEST', 'SUD']).nullable().optional(),
    wilayaName: z.string().nullable().optional(),
  }),
  recent: z.array(trophyHistoryItemSchema),
  totals: z.object({
    all: z.number(),
    championships: z.number(),
    cups: z.number(),
  }),
  trophies: z.array(trophyItemSchema),
});

export const trophyOfficeResponseSchema = z.object({
  trophies: trophyOfficeSchema,
});

export type TrophyOffice = z.infer<typeof trophyOfficeSchema>;
export type TrophyItem = z.infer<typeof trophyItemSchema>;

export function getMyClubTrophies() {
  return getJson('/trophies/my-club', trophyOfficeResponseSchema);
}
