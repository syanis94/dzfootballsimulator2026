import { AppError } from '../../http/app-error.js';
import { getDivisionRank, type DivisionLevelCode } from '../gameplay/gameplay.constants.js';
import {
  calculatePlayerValueMinor,
  normalizePlayerReleaseClauseMinor,
  normalizePlayerValueMinor,
} from '../squad/player-valuation.js';
import { normalizePlayerRatings } from '../squad/player-rating-balance.js';

const dayMs = 24 * 60 * 60 * 1000;
const summerWindowDays = 10;
const winterWindowDays = 3;
const retirementAge = 37;

export type TransferMarketSource = 'FREE_AGENT' | 'LISTED_BY_CLUB';
export type TransferMarketSourceFilter = 'ALL' | TransferMarketSource;
export type TransferArrivalMode = 'IMMEDIATE' | 'NEXT_WINDOW';
export type TransferWindowCode = 'CLOSED' | 'SUMMER' | 'WINTER';
export type TransferClubKind = 'BOT' | 'HUMAN' | null;
export type TransferPlayerPosition =
  | 'GK'
  | 'RB'
  | 'CB'
  | 'LB'
  | 'RWB'
  | 'LWB'
  | 'DM'
  | 'CM'
  | 'AM'
  | 'RM'
  | 'LM'
  | 'RW'
  | 'LW'
  | 'ST';
export type TransferPreferredFoot = 'BOTH' | 'LEFT' | 'RIGHT';
export type TransferMarketSector = 'EST' | 'NORD' | 'OUEST' | 'SUD';

export type TransferPlayerAttributes = {
  agility: number;
  crossing: number;
  decisions: number;
  dribbling: number;
  finishing: number;
  handling: number;
  heading: number;
  leadership: number;
  pace: number;
  passing: number;
  positioning: number;
  reflexes: number;
  setPieces: number;
  stamina: number;
  strength: number;
  tackling: number;
  technique: number;
  vision: number;
  workRate: number;
};

export type TransferSeasonRecord = {
  endsAt: Date;
  startsAt: Date;
};

export type TransferMarketClubRecord = {
  budgetMinor: number;
  divisionId: string | null;
  divisionLevel: DivisionLevelCode;
  id: string;
  name: string;
  regionId: string | null;
  season: TransferSeasonRecord & {
    id: string;
    name: string;
  };
  sector: TransferMarketSector | null;
  transferPressure: number;
  wilayaId: string | null;
};

export type TransferMarketPlayerRecord = {
  attributes: TransferPlayerAttributes;
  age: number;
  clubId: string | null;
  clubCrestUrl?: string | null;
  clubDivisionId?: string | null;
  clubDivisionLevel?: DivisionLevelCode | null;
  clubKind: TransferClubKind;
  clubName: string | null;
  clubRegionId?: string | null;
  clubSector?: TransferMarketSector | null;
  clubWilayaId?: string | null;
  contract: {
    expiresAt: Date;
    releaseClauseMinor: number | null;
    salaryMinor: number;
    valueMinor: number;
  } | null;
  displayName: string;
  id: string;
  askingPriceMinor?: number | null;
  overall: number;
  position: TransferPlayerPosition;
  preferredFoot: TransferPreferredFoot;
  potential: number;
  isTransferListed?: boolean;
  negotiationStatus?: 'ACTIVE' | 'AGREEMENT' | null;
};

export type TransferMarketPlayer = {
  affordability: 'BUDGET_OK' | 'EXPENSIVE';
  attributes: TransferPlayerAttributes;
  age: number;
  arrivalLabel: string;
  arrivalMode: TransferArrivalMode;
  clubName: string | null;
  clubCrestUrl?: string | null;
  contractExpiresAt: string | null;
  displayName: string;
  id: string;
  negotiationStatusLabel: string;
  overall: number;
  position: TransferPlayerPosition;
  preferredFoot: TransferPreferredFoot;
  potential: number;
  releaseClauseMinor: number | null;
  salaryMinor: number;
  source: TransferMarketSource;
  sourceLabel: string;
  valueMinor: number;
};

export type TransferWindowStatus = {
  arrivalLabel: string;
  arrivalMode: TransferArrivalMode;
  closesAt: string | null;
  code: TransferWindowCode;
  currentWindowLabel: string | null;
  daysRemaining: number | null;
  isOpen: boolean;
  negotiationsAllowed: true;
  nextWindowClosesAt: string;
  nextWindowLabel: string;
  nextWindowOpensAt: string;
};

export type TransferMarketOffice = {
  club: {
    id: string;
    name: string;
  };
  filters: {
    age: {
      max: number;
      min: number;
    };
    overall: {
      max: number;
      min: number;
    };
    positions: TransferPlayerPosition[];
    potential: {
      max: number;
      min: number;
    };
    priceMinor: {
      max: number;
      min: number;
    };
    sources: TransferMarketSourceFilter[];
  };
  players: TransferMarketPlayer[];
  summary: {
    availablePlayers: number;
    averageTargetPlayerValueMinor: number;
    freeAgents: number;
    listedByClub: number;
    maxSuggestedSignings: number;
    retiredFiltered: number;
    safeTransferBudgetMinor: number;
    transferPressure: number;
  };
  window: TransferWindowStatus;
};

export type TransferMarketRepository = {
  findClubByOwnerId: (userId: string) => Promise<TransferMarketClubRecord | null>;
  listMarketPlayers: (club: TransferMarketClubRecord) => Promise<TransferMarketPlayerRecord[]>;
};

export class TransferMarketService {
  constructor(
    private readonly repository: TransferMarketRepository,
    private readonly nowProvider: () => Date = () => new Date(),
  ) {}

  async getMyTransferMarket(userId: string) {
    const club = await this.repository.findClubByOwnerId(userId);
    if (!club) {
      throw new AppError('Aucun club trouvé pour afficher le mercato.', 404, 'CLUB_NOT_FOUND');
    }

    const players = await this.repository.listMarketPlayers(club);
    return buildTransferMarketOffice({
      club,
      now: this.nowProvider(),
      players,
      season: club.season,
    });
  }
}

export function buildTransferMarketOffice(input: {
  club: Pick<TransferMarketClubRecord, 'budgetMinor' | 'id' | 'name' | 'transferPressure'> & {
    divisionId?: string | null;
    divisionLevel?: DivisionLevelCode | null;
    regionId?: string | null;
    sector?: TransferMarketSector | null;
    wilayaId?: string | null;
  };
  now: Date;
  players: TransferMarketPlayerRecord[];
  season: TransferSeasonRecord;
}): TransferMarketOffice {
  const window = resolveTransferWindow(input.season, input.now);
  const marketDivisionLevel = input.club.divisionLevel ?? 'WILAYA';
  const retiredFiltered = input.players.filter((player) => player.age > retirementAge).length;
  const safeTransferBudgetMinor = Math.round(Math.max(0, input.club.budgetMinor) * 0.35);
  const playerEntries = input.players
    .filter((player) => player.age <= retirementAge)
    .filter((player) => player.clubId !== input.club.id)
    .filter((player) => player.clubId === null || player.clubKind === 'BOT' || player.isTransferListed)
    .filter((player) => isPlayerInTransferMarketScope(input.club, player))
    .filter((player) => player.negotiationStatus !== 'AGREEMENT')
    .map((record) => ({
      player: mapMarketPlayer(record, window, safeTransferBudgetMinor, marketDivisionLevel),
      record,
    }))
    .sort(compareMarketPlayerEntries)
    .slice(0, 48);
  const players = playerEntries.map((entry) => entry.player);

  const values = players.map((player) => player.valueMinor);
  const overalls = players.map((player) => player.overall);
  const potentials = players.map((player) => player.potential);
  const ages = players.map((player) => player.age);
  const positions = Array.from(new Set(players.map((player) => player.position))).sort();
  const averageTargetPlayerValueMinor = Math.round(
    safeTransferBudgetMinor / Math.max(1, Math.min(5, players.length || 5)),
  );

  return {
    club: {
      id: input.club.id,
      name: input.club.name,
    },
    filters: {
      age: buildNumberRange(ages, 16, retirementAge),
      overall: buildNumberRange(overalls, 45, 80),
      positions,
      potential: buildNumberRange(potentials, 50, 85),
      priceMinor: buildNumberRange(values, 0, safeTransferBudgetMinor),
      sources: ['ALL', 'FREE_AGENT', 'LISTED_BY_CLUB'],
    },
    players,
    summary: {
      availablePlayers: players.length,
      averageTargetPlayerValueMinor,
      freeAgents: players.filter((player) => player.source === 'FREE_AGENT').length,
      listedByClub: players.filter((player) => player.source === 'LISTED_BY_CLUB').length,
      maxSuggestedSignings: Math.min(5, Math.max(1, Math.floor(safeTransferBudgetMinor / Math.max(1, average(values))))),
      retiredFiltered,
      safeTransferBudgetMinor,
      transferPressure: input.club.transferPressure,
    },
    window,
  };
}

export function isPlayerInTransferMarketScope(
  club: Pick<TransferMarketClubRecord, 'id' | 'transferPressure'> & {
    divisionId?: string | null;
    divisionLevel?: DivisionLevelCode | null;
    regionId?: string | null;
    sector?: TransferMarketSector | null;
    wilayaId?: string | null;
  },
  player: TransferMarketPlayerRecord,
) {
  if (!player.clubId) return true;

  const hasSellerScope = Boolean(
    player.clubDivisionId ||
    player.clubDivisionLevel ||
    player.clubRegionId ||
    player.clubSector ||
    player.clubWilayaId
  );
  if (!hasSellerScope) return true;

  const buyerLevel = club.divisionLevel ?? 'WILAYA';
  const sellerLevel = player.clubDivisionLevel ?? 'WILAYA';
  const buyerRank = getDivisionRank(buyerLevel);
  const sellerRank = getDivisionRank(sellerLevel);
  const sameDivision = Boolean(club.divisionId && player.clubDivisionId === club.divisionId);
  const sameWilaya = Boolean(club.wilayaId && player.clubWilayaId === club.wilayaId);
  const sameRegion = Boolean(club.regionId && player.clubRegionId === club.regionId);
  const sameSector = Boolean(club.sector && player.clubSector === club.sector);

  if (buyerRank <= getDivisionRank('WILAYA')) {
    return (sameDivision || sameWilaya || sameRegion) && sellerRank <= getDivisionRank('REGIONAL');
  }

  if (buyerRank <= getDivisionRank('REGIONAL')) {
    return (sameRegion || sameSector) && sellerRank <= getDivisionRank('SECTOR');
  }

  if (buyerRank <= getDivisionRank('NATIONAL3')) {
    return sameSector || sellerRank >= getDivisionRank('NATIONAL3');
  }

  return true;
}

export function resolveTransferWindow(season: TransferSeasonRecord, now: Date): TransferWindowStatus {
  const postSeasonSummerStart = season.endsAt;
  const postSeasonSummerEnd = addDays(postSeasonSummerStart, summerWindowDays);
  const winterStart = addDays(season.startsAt, Math.max(10, Math.floor((season.endsAt.getTime() - season.startsAt.getTime()) / dayMs / 2)));
  const winterEnd = addDays(winterStart, winterWindowDays);

  const activeWindow =
    containsDate(winterStart, winterEnd, now)
        ? { closesAt: winterEnd, code: 'WINTER' as const, label: 'Mercato hivernal' }
        : containsDate(postSeasonSummerStart, postSeasonSummerEnd, now)
          ? { closesAt: postSeasonSummerEnd, code: 'SUMMER' as const, label: 'Mercato estival' }
          : null;

  const nextWindow = activeWindow
    ? {
        closesAt: activeWindow.closesAt,
        label: activeWindow.label,
        opensAt: activeWindow.code === 'WINTER' ? winterStart : postSeasonSummerStart,
      }
    : findNextTransferWindow([
        { closesAt: winterEnd, label: 'Mercato hivernal', opensAt: winterStart },
        { closesAt: postSeasonSummerEnd, label: 'Mercato estival', opensAt: postSeasonSummerStart },
        {
          closesAt: addDays(postSeasonSummerStart, 365 + summerWindowDays),
          label: 'Mercato estival',
          opensAt: addDays(postSeasonSummerStart, 365),
        },
      ], now);

  return {
    arrivalLabel: activeWindow ? 'Arrivée immédiate' : 'Arrivée au prochain mercato',
    arrivalMode: activeWindow ? 'IMMEDIATE' : 'NEXT_WINDOW',
    closesAt: activeWindow ? activeWindow.closesAt.toISOString() : null,
    code: activeWindow?.code ?? 'CLOSED',
    currentWindowLabel: activeWindow?.label ?? null,
    daysRemaining: activeWindow ? Math.max(1, Math.ceil((activeWindow.closesAt.getTime() - now.getTime()) / dayMs)) : null,
    isOpen: Boolean(activeWindow),
    negotiationsAllowed: true,
    nextWindowClosesAt: nextWindow.closesAt.toISOString(),
    nextWindowLabel: nextWindow.label,
    nextWindowOpensAt: nextWindow.opensAt.toISOString(),
  };
}

function mapMarketPlayer(
  player: TransferMarketPlayerRecord,
  window: TransferWindowStatus,
  safeTransferBudgetMinor: number,
  divisionLevel: DivisionLevelCode,
): TransferMarketPlayer {
  const source = resolveMarketSource(player);
  const ratings = normalizePlayerRatings({
    divisionLevel,
    overallCurrent: player.overall,
    potential: player.potential,
  });
  const normalizedValueMinor = normalizePlayerValueMinor({
    age: player.age,
    currentValueMinor: player.contract?.valueMinor,
    divisionLevel,
    overallCurrent: ratings.overallCurrent,
    potential: ratings.potential,
  });
  const valueMinor = player.askingPriceMinor && player.clubId
    ? Math.max(0, player.askingPriceMinor)
    : normalizedValueMinor;
  const salaryMinor = player.contract?.salaryMinor ?? estimatePlayerSalaryMinor(valueMinor, ratings.overallCurrent);
  const releaseClauseMinor = source === 'FREE_AGENT'
    ? null
    : normalizePlayerReleaseClauseMinor({
        currentReleaseClauseMinor: player.contract?.releaseClauseMinor,
        valueMinor,
      });

  return {
    affordability: valueMinor <= safeTransferBudgetMinor ? 'BUDGET_OK' : 'EXPENSIVE',
    attributes: player.attributes,
    age: player.age,
    arrivalLabel: window.arrivalLabel,
    arrivalMode: window.arrivalMode,
    clubName: player.clubName,
    clubCrestUrl: player.clubCrestUrl ?? null,
    contractExpiresAt: player.contract?.expiresAt.toISOString() ?? null,
    displayName: player.displayName,
    id: player.id,
    negotiationStatusLabel: player.negotiationStatus === 'ACTIVE' ? 'Déjà en négociation' : 'Négociation possible',
    overall: ratings.overallCurrent,
    position: player.position,
    preferredFoot: player.preferredFoot,
    potential: ratings.potential,
    releaseClauseMinor,
    salaryMinor,
    source,
    sourceLabel: formatMarketSource(source),
    valueMinor,
  };
}

function resolveMarketSource(player: TransferMarketPlayerRecord): TransferMarketSource {
  if (!player.clubId) return 'FREE_AGENT';
  return 'LISTED_BY_CLUB';
}

function formatMarketSource(source: TransferMarketSource) {
  if (source === 'FREE_AGENT') return 'Joueur libre';
  return 'Mis en vente';
}

function compareMarketPlayers(left: TransferMarketPlayer, right: TransferMarketPlayer) {
  return (
    sourcePriority(left.source) - sourcePriority(right.source) ||
    right.potential - left.potential ||
    right.overall - left.overall ||
    left.valueMinor - right.valueMinor ||
    left.displayName.localeCompare(right.displayName)
  );
}

function compareMarketPlayerEntries(
  left: { player: TransferMarketPlayer; record: TransferMarketPlayerRecord },
  right: { player: TransferMarketPlayer; record: TransferMarketPlayerRecord },
) {
  return (
    marketAvailabilityPriority(left) - marketAvailabilityPriority(right) ||
    compareMarketPlayers(left.player, right.player)
  );
}

function marketAvailabilityPriority(entry: { player: TransferMarketPlayer; record: TransferMarketPlayerRecord }) {
  if (entry.record.clubId && entry.record.isTransferListed) return 0;
  if (entry.player.source === 'FREE_AGENT') return 1;
  return 2;
}

function sourcePriority(source: TransferMarketSource) {
  if (source === 'FREE_AGENT') return 0;
  return 1;
}

function buildNumberRange(values: number[], fallbackMin: number, fallbackMax: number) {
  if (!values.length) {
    return {
      max: fallbackMax,
      min: fallbackMin,
    };
  }

  return {
    max: Math.max(...values),
    min: Math.min(...values),
  };
}

function estimatePlayerValueMinor(
  player: Pick<TransferMarketPlayerRecord, 'age' | 'overall' | 'potential'>,
  divisionLevel: DivisionLevelCode,
) {
  return calculatePlayerValueMinor({
    age: player.age,
    divisionLevel,
    overallCurrent: player.overall,
    potential: player.potential,
  });
}

function estimatePlayerSalaryMinor(valueMinor: number, overall: number) {
  const pressure = overall >= 70 ? 0.11 : overall >= 62 ? 0.085 : 0.065;
  return Math.max(30_000, Math.round(valueMinor * pressure));
}

function average(values: number[]) {
  if (!values.length) return 1;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function containsDate(start: Date, end: Date, value: Date) {
  return value.getTime() >= start.getTime() && value.getTime() < end.getTime();
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * dayMs);
}

function findNextTransferWindow(
  windows: Array<{ closesAt: Date; label: string; opensAt: Date }>,
  now: Date,
) {
  return windows
    .filter((window) => window.closesAt.getTime() > now.getTime())
    .sort((left, right) => left.opensAt.getTime() - right.opensAt.getTime())[0] ?? windows[windows.length - 1]!;
}
