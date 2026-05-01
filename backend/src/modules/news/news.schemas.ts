import { z } from 'zod';

const openAnswer = z.string().trim().min(2).max(600);

export const elHeddafInterviewSchema = z.object({
  ambition: openAnswer,
  identity: openAnswer,
  playStyle: openAnswer,
  promise: openAnswer,
  supporters: openAnswer,
});
