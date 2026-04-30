import { AppError } from '../../http/app-error.js';
import { formationSlots, supportedFormations } from './tactic-formations.js';
import type {
  PublicTactic,
  SaveTacticInput,
  TacticClub,
  TacticClubPlayer,
  TacticFormation,
  TacticInstructionInput,
  TacticRecord,
  TacticSlotInput,
  TacticsRepository,
} from './tactics.types.js';

export class TacticsService {
  constructor(private readonly repository: TacticsRepository) {}

  async getMyTactic(userId: string): Promise<PublicTactic> {
    const club = await this.getClub(userId);
    const tactic = await this.repository.findTacticByClubId(club.id);

    if (tactic) {
      return toPublicTactic(tactic);
    }

    return toPublicTactic(await this.repository.saveTactic(club.id, createDefaultTactic(club)));
  }

  async saveMyTactic(userId: string, input: SaveTacticInput): Promise<PublicTactic> {
    const club = await this.getClub(userId);
    const normalized = normalizeInput(input);
    validateTactic(club, normalized);

    return toPublicTactic(await this.repository.saveTactic(club.id, normalized));
  }

  private async getClub(userId: string): Promise<TacticClub> {
    const club = await this.repository.findClubForManager(userId);
    if (!club) {
      throw new AppError('Club was not found for this manager.', 404, 'CLUB_NOT_FOUND');
    }
    return club;
  }
}

function createDefaultTactic(club: TacticClub): SaveTacticInput {
  const formation: TacticFormation = 'FOUR_THREE_THREE';
  const usedPlayerIds = new Set<string>();

  return {
    defensiveLine: 'MEDIUM',
    formation,
    mentality: 'BALANCED',
    passingStyle: 'SHORT',
    pressing: 'HIGH',
    tempo: 'NORMAL',
    width: 'WIDE',
    instructions: [],
    slots: formationSlots[formation].map((slot) => {
      const player = pickPlayerForSlot(club.players, slot.position, usedPlayerIds);
      if (player) {
        usedPlayerIds.add(player.id);
      }

      return {
        playerId: player?.id ?? null,
        slotKey: slot.slotKey,
      };
    }),
  };
}

function normalizeInput(input: SaveTacticInput): SaveTacticInput {
  return {
    ...input,
    instructions: input.instructions.map((instruction) => ({
      ...instruction,
      playerId: instruction.playerId.trim(),
    })),
    slots: input.slots.map((slot) => ({
      playerId: slot.playerId?.trim() || null,
      slotKey: slot.slotKey.trim(),
    })),
  };
}

function validateTactic(club: TacticClub, input: SaveTacticInput) {
  if (!supportedFormations.includes(input.formation)) {
    throw new AppError('Formation is not supported.', 400, 'TACTIC_FORMATION_INVALID');
  }

  const playerIds = new Set(club.players.map((player) => player.id));
  const validSlotKeys = new Set(formationSlots[input.formation].map((slot) => slot.slotKey));
  const placedPlayers = new Set<string>();

  for (const slot of input.slots) {
    if (!validSlotKeys.has(slot.slotKey)) {
      throw new AppError('Tactic slot does not belong to this formation.', 400, 'TACTIC_SLOT_INVALID');
    }

    if (!slot.playerId) {
      continue;
    }

    if (!playerIds.has(slot.playerId)) {
      throw new AppError('Player does not belong to this club.', 403, 'TACTIC_PLAYER_NOT_OWNED');
    }

    if (placedPlayers.has(slot.playerId)) {
      throw new AppError('Player cannot be placed twice.', 400, 'TACTIC_DUPLICATE_PLAYER');
    }
    placedPlayers.add(slot.playerId);
  }

  const instructedPlayers = new Set<string>();
  for (const instruction of input.instructions) {
    if (!playerIds.has(instruction.playerId)) {
      throw new AppError('Player does not belong to this club.', 403, 'TACTIC_PLAYER_NOT_OWNED');
    }
    if (instructedPlayers.has(instruction.playerId)) {
      throw new AppError('Player instructions are duplicated.', 400, 'TACTIC_DUPLICATE_INSTRUCTION');
    }
    instructedPlayers.add(instruction.playerId);
  }
}

function pickPlayerForSlot(
  players: TacticClubPlayer[],
  position: TacticClubPlayer['position'],
  usedPlayerIds: Set<string>,
) {
  return (
    players.find((player) => player.position === position && !usedPlayerIds.has(player.id)) ??
    players.find((player) => !usedPlayerIds.has(player.id)) ??
    null
  );
}

function toPublicTactic(tactic: TacticRecord): PublicTactic {
  return {
    club: tactic.club,
    collective: {
      defensiveLine: tactic.defensiveLine,
      mentality: tactic.mentality,
      passingStyle: tactic.passingStyle,
      pressing: tactic.pressing,
      tempo: tactic.tempo,
      width: tactic.width,
    },
    formation: tactic.formation,
    id: tactic.id,
    instructions: tactic.instructions,
    slots: tactic.slots.slice().sort((left, right) => left.sortOrder - right.sortOrder),
  };
}

export function buildSlotsForFormation(
  formation: TacticFormation,
  slots: TacticSlotInput[],
) {
  const playerBySlotKey = new Map(slots.map((slot) => [slot.slotKey, slot.playerId ?? null]));
  return formationSlots[formation].map((slot) => ({
    ...slot,
    playerId: playerBySlotKey.get(slot.slotKey) ?? null,
  }));
}

export function defaultInstruction(playerId: string): TacticInstructionInput {
  return {
    marking: 'NORMAL',
    passes: 'BALANCED',
    playerId,
    pressing: 'NORMAL',
    runs: 'BALANCED',
    shooting: 'NORMAL',
    support: 'BALANCED',
  };
}
