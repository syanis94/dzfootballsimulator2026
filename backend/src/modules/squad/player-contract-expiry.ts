export type ContractExpiryClubKind = 'BOT' | 'HUMAN';

export function buildPlayerContractExpiryDate(
  seedKey: string,
  age: number,
  clubKind: ContractExpiryClubKind,
  baseYear = 2026,
) {
  const maxYears = age >= 33 ? 2 : age <= 21 ? 4 : 3;
  const minYears = clubKind === 'BOT' && age >= 31 ? 1 : 1;
  const durationYears = seededNumber(`${seedKey}:${age}:${clubKind}:contract`, minYears, maxYears);
  return new Date(Date.UTC(baseYear + durationYears, 5, 30));
}

function seededNumber(seed: string, min: number, max: number) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return min + (hash % (max - min + 1));
}
