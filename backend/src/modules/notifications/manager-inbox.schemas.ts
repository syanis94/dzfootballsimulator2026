import { z } from 'zod';

export const getManagerInboxQuerySchema = z
  .object({
    category: z
      .enum([
        'CONTRACT',
        'DISCIPLINE',
        'FRIENDLY',
        'NEWS',
        'PLAYER_MORALE',
        'PLAYER_RAISE',
        'PLAYER_STARTING',
        'PRESS',
        'SOCIAL',
        'TEAM_MORALE',
      ])
      .optional(),
  })
  .default({});

export const markManagerInboxReadSchema = z
  .object({
    messageIds: z.array(z.string()).optional(),
  })
  .default({});

export const respondManagerInboxMessageSchema = z.object({
  action: z.enum([
    'ACCEPT_RAISE',
    'ARCHIVE',
    'DELAY_STARTING',
    'DEMAND_TRAINING',
    'DISMISS_CONCERN',
    'ENCOURAGE_PLAYER',
    'FINE_PLAYER',
    'OPEN_NEGOTIATION',
    'PROMISE_STARTING',
    'REASSURE_PLAYER',
    'REJECT_RAISE',
    'WARN_PLAYER',
  ]),
  messageId: z.string(),
});
