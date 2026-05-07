import { formatHourLabel } from '@/shared/formatters/time-format';

export function buildFriendlyChallengeMessage({
  challengeId,
  scheduledAt,
  venueLabel,
}: {
  challengeId: string;
  scheduledAt: Date;
  venueLabel: string;
}) {
  return `⚽ Demande match amical\n📅 ${formatChallengeDate(scheduledAt)}\n⏰ ${formatChallengeTime(scheduledAt)}\n📍 ${venueLabel}\n[challenge:${challengeId}]`;
}

export function getFriendlyChallengeVenueLabel(venue?: string | null) {
  if (venue === 'AWAY') return 'Extérieur';
  if (venue === 'NEUTRAL') return 'Stade neutre';
  return 'Domicile';
}

export function parseFriendlyChallengeScheduledAt(value?: string | null, fallback = new Date()) {
  if (!value) {
    return fallback;
  }

  const scheduledAt = new Date(value);
  return Number.isNaN(scheduledAt.getTime()) ? fallback : scheduledAt;
}

function formatChallengeDate(d: Date) {
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatChallengeTime(d: Date) {
  return formatHourLabel(d);
}
