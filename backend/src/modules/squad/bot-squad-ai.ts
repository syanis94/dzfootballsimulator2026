const oneYearMs = 365 * 24 * 60 * 60 * 1000;

export type BotSquadAiPlayer = {
  age: number;
  contractExpiresAt: Date | null;
  id: string;
  overall: number;
  position: string;
  potential: number;
};

export type BotSquadRefreshActions = {
  releasePlayerIds: string[];
  renewPlayerIds: string[];
  signFreePlayerIds: string[];
};

export function selectBotSquadRefreshActions(input: {
  freePlayers: Array<Omit<BotSquadAiPlayer, 'contractExpiresAt'>>;
  now: Date;
  squad: BotSquadAiPlayer[];
}): BotSquadRefreshActions {
  const renewPlayerIds = input.squad
    .filter((player) => player.contractExpiresAt && player.contractExpiresAt.getTime() - input.now.getTime() <= oneYearMs)
    .filter((player) => player.age <= 31 || player.overall >= 52)
    .sort(compareSquadValue)
    .map((player) => player.id);

  const weakAgingPlayers = input.squad
    .filter((player) => player.age >= 32 && player.overall <= 45)
    .sort(compareSquadValue)
    .slice(0, 2);

  const freeTargets = input.freePlayers
    .filter((player) => player.age <= 29)
    .sort((left, right) => right.overall + right.potential * 0.25 - (left.overall + left.potential * 0.25))
    .slice(0, weakAgingPlayers.length);

  return {
    releasePlayerIds: weakAgingPlayers
      .filter((player, index) => (freeTargets[index]?.overall ?? 0) >= player.overall + 5)
      .map((player) => player.id),
    renewPlayerIds,
    signFreePlayerIds: freeTargets
      .filter((player, index) => player.overall >= (weakAgingPlayers[index]?.overall ?? 99) + 5)
      .map((player) => player.id),
  };
}

function compareSquadValue(left: BotSquadAiPlayer, right: BotSquadAiPlayer) {
  return right.overall + right.potential * 0.2 - (left.overall + left.potential * 0.2);
}
