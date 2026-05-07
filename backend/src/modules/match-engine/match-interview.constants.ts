import { POST_MATCH_CONFERENCE_WINDOW_MS } from './match-timing.constants.js';

export const MATCH_PRE_CONFERENCE_CUTOFF_MINUTES = 10;
export const PRE_MATCH_TEAM_MORALE_BOOST = 1;
export const PRE_MATCH_FEATURED_PLAYER_MORALE_BOOST = 2;
const ALGERIA_UTC_OFFSET_MS = 60 * 60 * 1000;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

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

export function getPostMatchConferenceClosesAt(playedAt: Date | null, nextScheduledAt?: Date | null) {
  if (!playedAt) {
    return null;
  }

  if (
    nextScheduledAt &&
    nextScheduledAt.getTime() > playedAt.getTime() &&
    isSameAlgiersDay(playedAt, nextScheduledAt)
  ) {
    return new Date(playedAt.getTime() + POST_MATCH_CONFERENCE_WINDOW_MS);
  }

  return new Date(getEndOfAlgiersDayMs(playedAt.getTime()));
}

export function isPostMatchConferenceOpen(playedAt: Date | null, now: Date, nextScheduledAt?: Date | null) {
  const closesAt = getPostMatchConferenceClosesAt(playedAt, nextScheduledAt);
  return Boolean(playedAt && closesAt && now.getTime() >= playedAt.getTime() && now.getTime() <= closesAt.getTime());
}

function isSameAlgiersDay(left: Date, right: Date) {
  return getAlgiersDayNumber(left.getTime()) === getAlgiersDayNumber(right.getTime());
}

function getAlgiersDayNumber(timeMs: number) {
  return Math.floor((timeMs + ALGERIA_UTC_OFFSET_MS) / MILLISECONDS_PER_DAY);
}

function getEndOfAlgiersDayMs(timeMs: number) {
  return (getAlgiersDayNumber(timeMs) + 1) * MILLISECONDS_PER_DAY - ALGERIA_UTC_OFFSET_MS - 1;
}
