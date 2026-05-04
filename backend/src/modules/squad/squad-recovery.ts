import {
  CONDITION_RECOVERY_POINTS,
  getConditionRecoveryIntervalHours,
} from '../facilities/facilities-engine.js';

export type SquadConditionRecoveryPlayer = {
  conditionRecoveredAt: Date | null;
  fatigue: number;
  id: string;
  morale: number;
};

export type SquadConditionRecoveryUpdate = {
  conditionRecoveredAt: Date;
  fatigue: number;
  id: string;
  morale: number;
};

export function calculateSquadConditionRecoveryUpdates(input: {
  infirmaryLevel: number | undefined;
  now: Date;
  players: SquadConditionRecoveryPlayer[];
}): SquadConditionRecoveryUpdate[] {
  const intervalMs = getConditionRecoveryIntervalHours(input.infirmaryLevel) * 60 * 60 * 1000;

  return input.players.flatMap((player) => {
    if (!player.conditionRecoveredAt || intervalMs <= 0) {
      return [];
    }

    const elapsedCycles = Math.floor((input.now.getTime() - player.conditionRecoveredAt.getTime()) / intervalMs);
    if (elapsedCycles <= 0) {
      return [];
    }

    const recovery = CONDITION_RECOVERY_POINTS * elapsedCycles;

    return [
      {
        conditionRecoveredAt: new Date(player.conditionRecoveredAt.getTime() + elapsedCycles * intervalMs),
        fatigue: clampInt(player.fatigue - recovery, 0, 100),
        id: player.id,
        morale: clampInt(player.morale + recovery, 0, 100),
      },
    ];
  });
}

function clampInt(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(value)));
}
