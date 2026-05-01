import { formationSlots } from './tactic-formations.js';
import type {
  PassingRiskInstruction,
  SaveTacticInput,
  ShootingInstruction,
  SupportInstruction,
  TacticClubPlayer,
  TacticFormation,
  TacticInstructionInput,
  TacticPlayerPosition,
} from './tactics.types.js';

type BotTacticInput = {
  clubId: string;
  players: TacticClubPlayer[];
};

type BotTacticTemplate = Omit<SaveTacticInput, 'instructions' | 'slots'> & {
  style: 'COMPACT' | 'COUNTER' | 'PRESSING' | 'POSSESSION' | 'WIDE';
};

const botTacticTemplates: BotTacticTemplate[] = [
  {
    defensiveLine: 'HIGH',
    formation: 'FOUR_THREE_THREE',
    mentality: 'ATTACKING',
    passingStyle: 'DIRECT',
    pressing: 'HIGH',
    style: 'PRESSING',
    tempo: 'FAST',
    width: 'WIDE',
  },
  {
    defensiveLine: 'MEDIUM',
    formation: 'FOUR_TWO_THREE_ONE',
    mentality: 'BALANCED',
    passingStyle: 'SHORT',
    pressing: 'MEDIUM',
    style: 'POSSESSION',
    tempo: 'NORMAL',
    width: 'BALANCED',
  },
  {
    defensiveLine: 'LOW',
    formation: 'FIVE_THREE_TWO',
    mentality: 'DEFENSIVE',
    passingStyle: 'DIRECT',
    pressing: 'LOW',
    style: 'COMPACT',
    tempo: 'SLOW',
    width: 'NARROW',
  },
  {
    defensiveLine: 'MEDIUM',
    formation: 'FOUR_FOUR_TWO',
    mentality: 'BALANCED',
    passingStyle: 'MIXED',
    pressing: 'MEDIUM',
    style: 'COUNTER',
    tempo: 'FAST',
    width: 'BALANCED',
  },
  {
    defensiveLine: 'HIGH',
    formation: 'THREE_FIVE_TWO',
    mentality: 'ATTACKING',
    passingStyle: 'MIXED',
    pressing: 'HIGH',
    style: 'WIDE',
    tempo: 'NORMAL',
    width: 'WIDE',
  },
];

export function buildBotTacticProfile({ clubId, players }: BotTacticInput): SaveTacticInput {
  const template = botTacticTemplates[stableIndex(clubId, botTacticTemplates.length)];
  const slots = assignSlots(template.formation, players);

  return {
    defensiveLine: template.defensiveLine,
    formation: template.formation,
    instructions: buildInstructions(template, slots, players),
    mentality: template.mentality,
    passingStyle: template.passingStyle,
    pressing: template.pressing,
    slots: slots.map((slot) => ({
      playerId: slot.playerId,
      slotKey: slot.slotKey,
    })),
    tempo: template.tempo,
    width: template.width,
  };
}

function assignSlots(formation: TacticFormation, players: TacticClubPlayer[]) {
  const usedPlayerIds = new Set<string>();

  return formationSlots[formation].map((slot) => {
    const player = pickPlayerForPosition(players, slot.position, usedPlayerIds);
    if (player) {
      usedPlayerIds.add(player.id);
    }

    return {
      playerId: player?.id ?? null,
      position: slot.position,
      slotKey: slot.slotKey,
    };
  });
}

function pickPlayerForPosition(
  players: TacticClubPlayer[],
  position: TacticPlayerPosition,
  usedPlayerIds: Set<string>,
) {
  const candidates = compatiblePositions(position);
  return (
    players.find((player) => player.position === position && !usedPlayerIds.has(player.id)) ??
    players.find((player) => candidates.includes(player.position) && !usedPlayerIds.has(player.id)) ??
    players.find((player) => !usedPlayerIds.has(player.id)) ??
    null
  );
}

function compatiblePositions(position: TacticPlayerPosition): TacticPlayerPosition[] {
  const groups: Record<TacticPlayerPosition, TacticPlayerPosition[]> = {
    AM: ['AM', 'CM', 'LW', 'RW', 'ST'],
    CB: ['CB', 'DM', 'LB', 'RB'],
    CM: ['CM', 'DM', 'AM', 'LM', 'RM'],
    DM: ['DM', 'CM', 'CB'],
    GK: ['GK'],
    LB: ['LB', 'LWB', 'CB', 'LM'],
    LM: ['LM', 'LW', 'LWB', 'CM'],
    LW: ['LW', 'LM', 'AM', 'ST'],
    LWB: ['LWB', 'LB', 'LM', 'LW'],
    RB: ['RB', 'RWB', 'CB', 'RM'],
    RM: ['RM', 'RW', 'RWB', 'CM'],
    RW: ['RW', 'RM', 'AM', 'ST'],
    RWB: ['RWB', 'RB', 'RM', 'RW'],
    ST: ['ST', 'AM', 'LW', 'RW'],
  };

  return groups[position];
}

function buildInstructions(
  template: BotTacticTemplate,
  slots: Array<{ playerId: string | null; position: TacticPlayerPosition; slotKey: string }>,
  players: TacticClubPlayer[],
): TacticInstructionInput[] {
  const playersById = new Map(players.map((player) => [player.id, player]));

  return slots.flatMap((slot) => {
    if (!slot.playerId || slot.position === 'GK' || !playersById.has(slot.playerId)) {
      return [];
    }

    return [
      {
        marking: defensivePositions.has(slot.position) && template.style === 'COMPACT' ? 'TIGHT' : 'NORMAL',
        passes: passingFor(template, slot.position),
        playerId: slot.playerId,
        pressing: template.pressing === 'HIGH' ? 'INTENSE' : template.pressing === 'LOW' ? 'CONSERVE' : 'NORMAL',
        runs: attackingPositions.has(slot.position) || wingBackPositions.has(slot.position) ? 'YES' : 'BALANCED',
        shooting: shootingFor(slot.position),
        support: supportFor(template, slot.position),
      },
    ];
  });
}

function passingFor(template: BotTacticTemplate, position: TacticPlayerPosition): PassingRiskInstruction {
  if (template.style === 'POSSESSION') {
    return creativePositions.has(position) ? 'RISKY' : 'SAFE';
  }

  if (template.style === 'COUNTER' || template.style === 'PRESSING') {
    return attackingPositions.has(position) ? 'RISKY' : 'BALANCED';
  }

  return template.style === 'COMPACT' ? 'SAFE' : 'BALANCED';
}

function shootingFor(position: TacticPlayerPosition): ShootingInstruction {
  if (position === 'ST' || position === 'AM') {
    return 'FREQUENT';
  }

  return attackingPositions.has(position) ? 'NORMAL' : 'RARE';
}

function supportFor(template: BotTacticTemplate, position: TacticPlayerPosition): SupportInstruction {
  if (defensivePositions.has(position)) {
    return 'DEFEND';
  }

  if (template.style === 'COMPACT') {
    return wingBackPositions.has(position) ? 'BALANCED' : 'DEFEND';
  }

  if (attackingPositions.has(position) || wingBackPositions.has(position)) {
    return 'ATTACK';
  }

  return template.mentality === 'ATTACKING' ? 'ATTACK' : 'BALANCED';
}

function stableIndex(seed: string, modulo: number) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }

  return hash % modulo;
}

const attackingPositions = new Set<TacticPlayerPosition>(['AM', 'LM', 'LW', 'RM', 'RW', 'ST']);
const creativePositions = new Set<TacticPlayerPosition>(['AM', 'CM', 'LM', 'LW', 'RM', 'RW']);
const defensivePositions = new Set<TacticPlayerPosition>(['CB', 'DM', 'LB', 'RB']);
const wingBackPositions = new Set<TacticPlayerPosition>(['LWB', 'RWB']);
