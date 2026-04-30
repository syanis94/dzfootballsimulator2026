import type { GeneratedFixture } from './competition.types.js';

export const REQUIRED_CLUB_COUNT = 14;

export function generateDoubleRoundRobinFixtures(clubIds: string[]): GeneratedFixture[] {
  if (clubIds.length !== REQUIRED_CLUB_COUNT) {
    throw new Error(`Expected ${REQUIRED_CLUB_COUNT} clubs to generate a division calendar.`);
  }

  const teams = [...clubIds];
  const firstHalf: GeneratedFixture[] = [];
  const rounds = teams.length - 1;
  const matchesPerRound = teams.length / 2;

  for (let round = 0; round < rounds; round += 1) {
    for (let index = 0; index < matchesPerRound; index += 1) {
      const first = teams[index];
      const second = teams[teams.length - 1 - index];

      if (!first || !second || first === second) {
        throw new Error('Invalid round-robin pairing generated.');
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
    if (!fixed || !last) {
      throw new Error('Invalid round-robin rotation.');
    }
    teams.splice(0, teams.length, fixed, last, ...rotating);
  }

  const secondHalf = firstHalf.map((fixture) => ({
    homeClubId: fixture.awayClubId,
    awayClubId: fixture.homeClubId,
    matchday: fixture.matchday + rounds,
  }));

  return [...firstHalf, ...secondHalf];
}
