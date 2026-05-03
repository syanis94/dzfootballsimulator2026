import { POST_MATCH_CONFERENCE_WINDOW_MS } from './match-timing.constants.js';

export const MATCH_PRE_CONFERENCE_CUTOFF_MINUTES = 10;
export const PRE_MATCH_TEAM_MORALE_BOOST = 1;
export const PRE_MATCH_FEATURED_PLAYER_MORALE_BOOST = 2;

export function getPreMatchConferenceClosesAt(scheduledAt: Date | null) {
  if (!scheduledAt) {
    return null;
  }

  return new Date(scheduledAt.getTime() - MATCH_PRE_CONFERENCE_CUTOFF_MINUTES * 60 * 1000);
}

export function isPreMatchConferenceOpen(scheduledAt: Date | null, now: Date) {
  const closesAt = getPreMatchConferenceClosesAt(scheduledAt);
  return !closesAt || now.getTime() <= closesAt.getTime();
}

export function getPostMatchConferenceClosesAt(playedAt: Date | null) {
  if (!playedAt) {
    return null;
  }

  return new Date(playedAt.getTime() + POST_MATCH_CONFERENCE_WINDOW_MS);
}

export function isPostMatchConferenceOpen(playedAt: Date | null, now: Date) {
  const closesAt = getPostMatchConferenceClosesAt(playedAt);
  return Boolean(closesAt && now.getTime() <= closesAt.getTime());
}
