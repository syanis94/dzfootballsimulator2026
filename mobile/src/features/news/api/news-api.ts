import { z } from 'zod';

import { getJson, postJson } from '@/core/network/api-client';

const leagueNewsArticleSchema = z.object({
  body: z.string(),
  clubId: z.string().nullable(),
  createdAt: z.string(),
  divisionId: z.string(),
  id: z.string(),
  managerName: z.string(),
  payload: z.record(z.string(), z.unknown()).nullable().optional().default(null),
  source: z.string(),
  summary: z.string(),
  title: z.string(),
  type: z.enum([
    'INTERVIEW_MANAGER',
    'MANAGER_TAKEOVER',
    'POST_MATCH_INTERVIEW',
    'PRE_MATCH_INTERVIEW',
    'PLAYER_MOTM',
    'PLAYER_TOP_ASSIST',
    'PLAYER_TOP_SCORER',
    'RECRUITMENT',
    'TRANSFER_REQUEST',
  ]),
});

const newsFeedSchema = z.object({
  articles: z.array(leagueNewsArticleSchema),
});

const submitInterviewResponseSchema = z.object({
  article: leagueNewsArticleSchema,
});

export type LeagueNewsArticle = z.infer<typeof leagueNewsArticleSchema>;

export type ElHeddafInterviewInput = {
  ambition: string;
  identity: string;
  playStyle: string;
  promise: string;
  supporters: string;
};

export function getMyDivisionNews() {
  return getJson('/news/my-division', newsFeedSchema);
}

export function submitElHeddafInterview(input: ElHeddafInterviewInput) {
  return postJson('/news/el-heddaf-interview', submitInterviewResponseSchema, input);
}
