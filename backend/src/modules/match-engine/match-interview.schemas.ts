import { z } from 'zod';

export const matchInterviewSubmitSchema = z.object({
  answers: z.array(z.object({
    answer: z.string().trim().min(2).max(600),
    questionId: z.string().trim().min(1),
  })).length(3),
  fixtureId: z.string().trim().min(1),
  stage: z.enum(['PRE_MATCH', 'POST_MATCH']),
});
