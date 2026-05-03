export const MATCH_START_ACTION_WINDOW_MS = 2 * 60 * 1000;
export const MATCH_LIVE_DURATION_MS = 5 * 60 * 1000;
export const POST_MATCH_CONFERENCE_WINDOW_MS = 60 * 60 * 1000;

export type MatchLiveStatus = 'live' | 'played' | 'ready' | 'scheduled' | 'unknown';

type MatchTimingInput = {
  awayScore?: number | null;
  homeScore?: number | null;
  playedAt?: string | null;
  scheduledAt?: string | null;
  status?: string | null;
};

export function getMatchLiveStatus(match: MatchTimingInput, nowMs = Date.now()): MatchLiveStatus {
  if (match.status === 'PLAYED' || match.playedAt || (match.homeScore !== null && match.homeScore !== undefined && match.awayScore !== null && match.awayScore !== undefined)) {
    return 'played';
  }

  const kickoffMs = parseDateMs(match.scheduledAt);
  if (!kickoffMs) {
    return 'unknown';
  }

  if (nowMs >= kickoffMs && nowMs < kickoffMs + MATCH_LIVE_DURATION_MS) {
    return 'live';
  }

  if (nowMs >= kickoffMs - MATCH_START_ACTION_WINDOW_MS && nowMs < kickoffMs) {
    return 'ready';
  }

  return 'scheduled';
}

export function getMatchStatusLabel(match: MatchTimingInput, nowMs = Date.now()) {
  const status = getMatchLiveStatus(match, nowMs);
  if (status === 'played') {
    return formatMatchScore(match);
  }
  if (status === 'live') {
    return 'En cours';
  }
  if (status === 'ready') {
    return 'Coup d’envoi';
  }
  if (status === 'unknown') {
    return 'À définir';
  }

  return 'Programmé';
}

export function formatMatchScore(match: MatchTimingInput) {
  return match.homeScore !== null && match.homeScore !== undefined && match.awayScore !== null && match.awayScore !== undefined
    ? `${match.homeScore} - ${match.awayScore}`
    : '-';
}

export function isPostMatchConferenceWindow(match: MatchTimingInput, nowMs = Date.now()) {
  const playedMs = parseDateMs(match.playedAt);
  return Boolean(playedMs && nowMs >= playedMs && nowMs <= playedMs + POST_MATCH_CONFERENCE_WINDOW_MS);
}

function parseDateMs(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const dateMs = new Date(value).getTime();
  return Number.isNaN(dateMs) ? null : dateMs;
}
