export function formatHourLabel(date: Date, options: { timeZone?: string } = {}) {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    hour12: false,
    minute: '2-digit',
    timeZone: options.timeZone,
  }).formatToParts(date);
  const hour = parts.find((part) => part.type === 'hour')?.value ?? '00';
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '00';
  const hourLabel = String(Number(hour));

  return minute === '00' ? `${hourLabel}h` : `${hourLabel}h${minute}`;
}
