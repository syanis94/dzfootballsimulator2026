import { calculatePlayerOverall } from './player-overall.js';
import { calculateTeamOverall } from './team-overall.js';
import type {
  PlayerAttributes,
  SquadPlayerPersonality,
  SquadPlayerPosition,
  SquadPlayerStatus,
  SquadPreferredFoot,
} from './squad.types.js';

export type AssignablePoolPlayer = {
  age: number;
  attributes: PlayerAttributes;
  clubId: null;
  displayName: string;
  fatigue: number;
  id: string;
  jerseyNumber: null;
  morale: number;
  personality: SquadPlayerPersonality;
  position: SquadPlayerPosition;
  potential: number;
  preferredFoot: SquadPreferredFoot;
  status: SquadPlayerStatus;
};

export type AssignedSquadPlayer = Omit<AssignablePoolPlayer, 'clubId' | 'jerseyNumber'> & {
  clubId: string;
  jerseyNumber: number;
};

type AssignBalancedSquadInput = {
  freePlayers: AssignablePoolPlayer[];
  seedKey: string;
  targetMax?: number;
  targetMin?: number;
};

export const SQUAD_POSITION_PLAN: SquadPlayerPosition[] = [
  'GK',
  'GK',
  'GK',
  'RB',
  'RB',
  'LB',
  'LB',
  'CB',
  'CB',
  'CB',
  'CB',
  'DM',
  'DM',
  'CM',
  'CM',
  'CM',
  'CM',
  'AM',
  'AM',
  'RW',
  'RW',
  'LW',
  'LW',
  'ST',
  'ST',
];

export function assignBalancedSquadFromPool({
  freePlayers,
  seedKey,
  targetMax = 65,
  targetMin = 60,
}: AssignBalancedSquadInput): AssignedSquadPlayer[] {
  const target = Math.round((targetMin + targetMax) / 2);
  const selected: AssignablePoolPlayer[] = [];
  const usedPlayerIds = new Set<string>();

  for (const position of SQUAD_POSITION_PLAN) {
    const player = pickBestAvailablePlayer(freePlayers, position, usedPlayerIds, target, seedKey);
    if (!player) {
      throw new Error(`POOL_EXHAUSTED: missing free player for ${position}`);
    }
    selected.push(player);
    usedPlayerIds.add(player.id);
  }

  const assigned = selected.map((player, index) => ({
    ...player,
    clubId: seedKey,
    jerseyNumber: index + 1,
  }));
  const teamOverall = calculateTeamOverall(assigned);

  if (teamOverall < targetMin || teamOverall > targetMax) {
    throw new Error(`POOL_TARGET_UNREACHABLE: team overall ${teamOverall}`);
  }

  return assigned;
}

function pickBestAvailablePlayer(
  players: AssignablePoolPlayer[],
  position: SquadPlayerPosition,
  usedPlayerIds: Set<string>,
  target: number,
  seedKey: string,
) {
  return players
    .filter((player) => player.position === position && !usedPlayerIds.has(player.id))
    .map((player) => ({
      player,
      distance: Math.abs(calculatePlayerOverall(player.position, player.attributes) - target),
      tieBreaker: hashString(`${seedKey}:${player.id}`),
    }))
    .sort((left, right) => left.distance - right.distance || left.tieBreaker - right.tieBreaker)[0]
    ?.player ?? null;
}

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
