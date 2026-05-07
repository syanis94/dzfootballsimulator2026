import { formatHourLabel } from './time-format';

describe('formatHourLabel', () => {
  it('formats full hours with a 24-hour h label', () => {
    expect(formatHourLabel(new Date('2026-05-11T13:00:00.000Z'), { timeZone: 'UTC' })).toBe('13h');
    expect(formatHourLabel(new Date('2026-05-11T14:00:00.000Z'), { timeZone: 'UTC' })).toBe('14h');
  });

  it('keeps minutes when they are useful', () => {
    expect(formatHourLabel(new Date('2026-05-11T20:30:00.000Z'), { timeZone: 'UTC' })).toBe('20h30');
  });

  it('formats kickoff times in Algeria time', () => {
    expect(formatHourLabel(new Date('2026-05-11T13:00:00.000Z'), { timeZone: 'Africa/Algiers' })).toBe('14h');
  });
});
