import { z } from 'zod';

import { getJson, postJson } from '@/core/network/api-client';

const teamStatsSchema = z.object({
  fouls: z.number(),
  injuries: z.number(),
  possession: z.number(),
  redCards: z.number(),
  shots: z.number(),
  shotsOnTarget: z.number(),
  xG: z.number(),
  yellowCards: z.number(),
});

const matchEventSchema = z.object({
  clubId: z.string(),
  description: z.string(),
  metadata: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
  minute: z.number(),
  playerId: z.string().optional(),
  relatedPlayerId: z.string().optional(),
  type: z.enum(['GOAL', 'INJURY', 'RED_CARD', 'SHOT', 'YELLOW_CARD']),
});

export const matchSimulationResultSchema = z.object({
  divisionId: z.string().optional(),
  events: z.array(matchEventSchema),
  fixtureId: z.string(),
  matchId: z.string().optional(),
  matchday: z.number(),
  playerRatings: z.array(z.object({
    clubId: z.string(),
    playerId: z.string(),
    rating: z.number(),
  })),
  score: z.object({
    away: z.number(),
    home: z.number(),
  }),
  stats: z.object({
    away: teamStatsSchema,
    home: teamStatsSchema,
  }),
});

const matchInterviewQuestionSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  stage: z.enum(['PRE_MATCH', 'POST_MATCH']),
  topic: z.enum([
    'IMPORTANCE',
    'OPPONENT',
    'OPPONENT_PLAYER',
    'OWN_PLAYER',
    'OWN_TEAM',
    'RESULT',
    'TACTICS',
  ]),
});

export const matchPressConferenceResponseSchema = z.object({
  conference: z.object({
    canSubmit: z.boolean().optional().default(true),
    closesAt: z.string().nullable().optional().default(null),
    fixture: z.object({
      awayClubName: z.string(),
      awayCrestUrl: z.string().nullable().optional(),
      awayScore: z.number().nullable(),
      divisionName: z.string(),
      homeClubName: z.string(),
      homeCrestUrl: z.string().nullable().optional(),
      homeScore: z.number().nullable(),
      id: z.string(),
      managerClubName: z.string(),
      managerIsHome: z.boolean(),
      matchday: z.number(),
      opponentClubName: z.string(),
      playedAt: z.string().nullable(),
      scheduledAt: z.string().nullable(),
      status: z.enum(['PLAYED', 'POSTPONED', 'SCHEDULED']),
    }),
    importance: z.object({
      label: z.string(),
      level: z.enum(['HIGH', 'LOW', 'NORMAL']),
      reasons: z.array(z.string()),
    }),
    questions: z.array(matchInterviewQuestionSchema).length(3),
    stage: z.enum(['PRE_MATCH', 'POST_MATCH']),
    submitted: z.boolean(),
  }).nullable(),
});

const matchInterviewArticleSchema = z.object({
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

const submitMatchInterviewResponseSchema = z.object({
  article: matchInterviewArticleSchema,
});

export type MatchSimulationResult = z.infer<typeof matchSimulationResultSchema>;
export type MatchPressConference = NonNullable<z.infer<typeof matchPressConferenceResponseSchema>['conference']>;
export type MatchInterviewSubmitInput = {
  answers: Array<{
    answer: string;
    questionId: string;
  }>;
  fixtureId: string;
  stage: MatchPressConference['stage'];
};

export function simulateNextMatch() {
  return postJson('/matches/simulate-next', matchSimulationResultSchema, {});
}

export function getMatchPressConference() {
  return getJson('/matches/press-conference', matchPressConferenceResponseSchema);
}

export function submitMatchPressConference(input: MatchInterviewSubmitInput) {
  return postJson('/matches/press-conference', submitMatchInterviewResponseSchema, input);
}
