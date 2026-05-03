export const MATCH_START_ACTION_WINDOW_MINUTES = 2;
export const MATCH_LIVE_DURATION_MINUTES = 5;
export const POST_MATCH_CONFERENCE_WINDOW_MINUTES = 60;

export const MATCH_START_ACTION_WINDOW_MS = MATCH_START_ACTION_WINDOW_MINUTES * 60 * 1000;
export const MATCH_LIVE_DURATION_MS = MATCH_LIVE_DURATION_MINUTES * 60 * 1000;
export const POST_MATCH_CONFERENCE_WINDOW_MS = POST_MATCH_CONFERENCE_WINDOW_MINUTES * 60 * 1000;

export function getMatchFullTimeAt(scheduledAt: Date | null, fallback: Date) {
  return scheduledAt ? new Date(scheduledAt.getTime() + MATCH_LIVE_DURATION_MS) : fallback;
}
