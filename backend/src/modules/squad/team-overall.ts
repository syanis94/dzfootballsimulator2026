import { calculatePlayerOverall } from './player-overall.js';
import type { PlayerAttributes, SquadPlayerPosition } from './squad.types.js';

export type TeamOverallPlayer = {
  attributes: PlayerAttributes;
  id: string;
  position: SquadPlayerPosition;
};

export function calculateTeamOverall(players: TeamOverallPlayer[]): number {
  if (players.length === 0) {
    return 0;
  }

  const starters = players
    .map((player) => calculatePlayerOverall(player.position, player.attributes))
    .sort((left, right) => right - left)
    .slice(0, 11);

  const total = starters.reduce((sum, overall) => sum + overall, 0);
  return Math.round(total / starters.length);
}
