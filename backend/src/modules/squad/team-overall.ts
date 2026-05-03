import { resolveVisiblePlayerOverall } from './player-overall.js';
import type { PlayerAttributes, SquadPlayerPosition } from './squad.types.js';

export type TeamOverallPlayer = {
  attributes: PlayerAttributes;
  id: string;
  overallCurrent?: number | null;
  position: SquadPlayerPosition;
};

export function calculateTeamOverall(players: TeamOverallPlayer[]): number {
  if (players.length === 0) {
    return 0;
  }

  const starters = players
    .map((player) => resolveVisiblePlayerOverall(player))
    .sort((left, right) => right - left)
    .slice(0, 11);

  const total = starters.reduce((sum, overall) => sum + overall, 0);
  return Math.round(total / starters.length);
}
