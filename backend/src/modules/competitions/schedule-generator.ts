import type { GeneratedFixture } from './competition.types.js';

export const REQUIRED_CLUB_COUNT = 14;
export const FIRST_HALF_MATCHDAY_COUNT = REQUIRED_CLUB_COUNT - 1;
export const FINAL_MATCHDAY = FIRST_HALF_MATCHDAY_COUNT * 2;

const kickoffSlots = [
  { hour: 12, minute: 0 },
  { hour: 13, minute: 30 },
  { hour: 15, minute: 0 },
  { hour: 16, minute: 30 },
  { hour: 18, minute: 0 },
  { hour: 19, minute: 30 },
  { hour: 21, minute: 0 },
  { hour: 22, minute: 0 },
  { hour: 23, minute: 0 },
] as const;
const leadKickoffSlotIndexes = [7, 2, 4, 8, 1, 5, 0, 6, 3] as const;

export function generateDoubleRoundRobinFixtures(clubIds: string[]): GeneratedFixture[] {
  if (clubIds.length !== REQUIRED_CLUB_COUNT) {
    throw new Error(`Expected ${REQUIRED_CLUB_COUNT} clubs to generate a division calendar.`);
  }

  const teams: Array<string | null> = clubIds.length % 2 === 0 ? [...clubIds] : [...clubIds, null];
  const firstHalf: GeneratedFixture[] = [];
  const rounds = teams.length - 1;
  const matchesPerRound = teams.length / 2;

  for (let round = 0; round < rounds; round += 1) {
    for (let index = 0; index < matchesPerRound; index += 1) {
      const first = teams[index];
      const second = teams[teams.length - 1 - index];

      if (first && second && first === second) {
        throw new Error('Invalid round-robin pairing generated.');
      }

      if (!first || !second) {
        firstHalf.push({
          homeClubId: first ?? second ?? null,
          awayClubId: null,
          matchday: round + 1,
        });
        continue;
      }

      const shouldFlipHome = (round + index) % 2 === 1;
      firstHalf.push({
        homeClubId: shouldFlipHome ? second : first,
        awayClubId: shouldFlipHome ? first : second,
        matchday: round + 1,
      });
    }

    const fixed = teams[0];
    const rotating = teams.slice(1);
    const last = rotating.pop();
    if (typeof fixed === 'undefined' || typeof last === 'undefined') {
      throw new Error('Invalid round-robin rotation.');
    }
    teams.splice(0, teams.length, fixed, last, ...rotating);
  }

  const secondHalf = firstHalf.map((fixture) => ({
    homeClubId: fixture.awayClubId ? fixture.awayClubId : fixture.homeClubId,
    awayClubId: fixture.awayClubId ? fixture.homeClubId : null,
    matchday: fixture.matchday + rounds,
  }));

  return [...firstHalf, ...secondHalf];
}

export function getScheduledAtForFixture(matchday: number, slotIndex: number) {
  const dayOffset =
    matchday <= FIRST_HALF_MATCHDAY_COUNT
      ? matchday - 1
      : matchday + 2;
  const shuffledSlots = getShuffledKickoffSlots(matchday);
  const slot = matchday === FINAL_MATCHDAY
    ? { hour: 20, minute: 0 }
    : shuffledSlots[slotIndex % shuffledSlots.length];

  return new Date(Date.UTC(2026, 4, 6 + dayOffset, slot.hour - 1, slot.minute, 0));
}

function getShuffledKickoffSlots(matchday: number) {
  const slots = [...kickoffSlots];
  let seed = createMatchdaySeed(matchday);

  for (let index = slots.length - 1; index > 0; index -= 1) {
    seed = nextSeed(seed);
    const swapIndex = seed % (index + 1);
    const slot = slots[index];
    slots[index] = slots[swapIndex];
    slots[swapIndex] = slot;
  }

  const leadSlotIndex = leadKickoffSlotIndexes[(matchday - 1) % leadKickoffSlotIndexes.length];
  const leadSlot = kickoffSlots[leadSlotIndex];
  const currentLeadIndex = slots.findIndex((slot) => slot.hour === leadSlot.hour && slot.minute === leadSlot.minute);

  if (currentLeadIndex > 0) {
    slots.splice(currentLeadIndex, 1);
    slots.unshift(leadSlot);
  }

  return slots;
}

function createMatchdaySeed(matchday: number) {
  return (matchday * 2654435761 + 0x9e3779b9) >>> 0;
}

function nextSeed(seed: number) {
  return (seed * 1664525 + 1013904223) >>> 0;
}
