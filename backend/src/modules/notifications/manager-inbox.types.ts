import type { Prisma } from '@prisma/client';
import type { DivisionLevelCode } from '../gameplay/gameplay.constants.js';

export type ManagerInboxCategory =
  | 'CONTRACT'
  | 'DISCIPLINE'
  | 'FRIENDLY'
  | 'NEWS'
  | 'PLAYER_MORALE'
  | 'PLAYER_RAISE'
  | 'PLAYER_STARTING'
  | 'PRESS'
  | 'SOCIAL'
  | 'TEAM_MORALE';

export type ManagerInboxPriority = 'HIGH' | 'LOW' | 'MEDIUM';
export type ManagerInboxResponseAction =
  | 'ACCEPT_RAISE'
  | 'ARCHIVE'
  | 'DELAY_STARTING'
  | 'DEMAND_TRAINING'
  | 'DISMISS_CONCERN'
  | 'ENCOURAGE_PLAYER'
  | 'FINE_PLAYER'
  | 'OPEN_NEGOTIATION'
  | 'PROMISE_STARTING'
  | 'REASSURE_PLAYER'
  | 'REJECT_RAISE'
  | 'WARN_PLAYER';

export type ManagerPlayerPromiseStatus = 'BROKEN_NOTIFIED' | 'KEPT_NOTIFIED' | 'PENDING';

export type ManagerInboxClubContext = {
  createdAt: Date;
  divisionId: string | null;
  divisionName: string | null;
  finance?: ManagerInboxFinanceContext | null;
  id: string;
  managerName: string | null;
  name: string;
};

export type ManagerInboxFinanceContext = {
  algeriaCupTicketPriceMinor: number;
  budgetMinor: number;
  championshipTicketPriceMinor: number;
  divisionLevel: DivisionLevelCode;
  matchDrawBonusMinor: number;
  matchWinBonusMinor: number;
  monthlyRevenueBase: number;
  monthlySalaryBill: number;
  reputation: number;
  sponsorExpiresAt: Date | null;
  sponsorMonthlyIncomeMinor: number;
  sponsorTier: string;
  stadiumAvgAttendanceRate: number;
  stadiumCapacity: number;
  stadiumConcessionRate: number;
  stadiumMaintenanceCostMinor: number;
  stadiumTicketPriceMinor: number;
  wilayaCupTicketPriceMinor: number;
};

export type ManagerInboxPlayerContext = {
  contract: {
    expiresAt: Date;
    salaryMinor: number;
  } | null;
  displayName: string;
  form: number;
  id: string;
  matchesPlayedThisDivisionCycle: number;
  morale: number;
  overall: number;
  personality: string;
  potential: number;
};

export type ManagerInboxMatchContext = {
  awayClubId: string | null;
  awayClubName: string;
  awayManagerName: string | null;
  homeClubId: string | null;
  homeClubName: string;
  homeManagerName: string | null;
  id: string;
  matchday: number;
  scheduledAt: Date | null;
} | null;

export type ManagerInboxNewsContext = {
  body: string;
  createdAt: Date;
  id: string;
  source: string;
  summary: string;
  title: string;
  type: string;
};

export type ManagerInboxContext = {
  club: ManagerInboxClubContext;
  news: ManagerInboxNewsContext[];
  nextMatch: ManagerInboxMatchContext;
  playedMatchCount: number;
  players: ManagerInboxPlayerContext[];
  teamOverall: number;
};

export type ManagerInboxMessage = {
  actionLabel: string | null;
  body: string;
  category: ManagerInboxCategory;
  clubId: string;
  createdAt: Date;
  fingerprint: string;
  id: string;
  metadata: Prisma.JsonValue | null;
  priority: ManagerInboxPriority;
  readAt: Date | null;
  resolvedAt: Date | null;
  responseChoices: ManagerInboxResponseAction[];
  source: string;
  summary: string;
  title: string;
  updatedAt: Date;
};

export type ManagerInboxDraft = {
  actionLabel?: string;
  body: string;
  category: ManagerInboxCategory;
  createdAt: Date;
  fingerprint: string;
  generatedBy?: string;
  metadata?: Prisma.InputJsonValue;
  priority: ManagerInboxPriority;
  responseChoices?: ManagerInboxResponseAction[];
  source: string;
  summary: string;
  title: string;
};

export type ManagerPlayerPromise = {
  baselineMatchesPlayed: number;
  clubId: string;
  createdAt: Date;
  dueMatchday: number | null;
  id: string;
  playerId: string;
  promisedAt: Date;
  resolvedAt: Date | null;
  sourceMessageId: string | null;
  status: ManagerPlayerPromiseStatus;
  updatedAt: Date;
};

export type ManagerPlayerPromiseInput = {
  baselineMatchesPlayed: number;
  clubId: string;
  dueMatchday: number | null;
  playerId: string;
  promisedAt: Date;
  sourceMessageId: string | null;
};

export type ManagerInboxResponseEffect = {
  moraleDelta: number;
  personalityReaction?: string;
  playerName?: string;
  teamEffect?: string;
};

export type ManagerInboxResponseInput = {
  action: ManagerInboxResponseAction;
  messageId: string;
};

export type ManagerInboxView = {
  items: ManagerInboxMessage[];
  playerCount: number;
  responseEffect: ManagerInboxResponseEffect | null;
  socialCount: number;
  unreadCount: number;
  urgentCount: number;
};

export type ManagerInboxRepository = {
  adjustPlayerMorale: (clubId: string, playerId: string, delta: number, now: Date) => Promise<void>;
  createPlayerPromise: (input: ManagerPlayerPromiseInput) => Promise<void>;
  findMessageById: (clubId: string, messageId: string) => Promise<ManagerInboxMessage | null>;
  findContextByOwnerId: (userId: string) => Promise<ManagerInboxContext | null>;
  listActiveMessages: (clubId: string, category?: ManagerInboxCategory) => Promise<ManagerInboxMessage[]>;
  listArchivedMessages: (clubId: string, limit?: number) => Promise<ManagerInboxMessage[]>;
  listPendingPlayerPromises: (clubId: string) => Promise<ManagerPlayerPromise[]>;
  markMessagesRead: (clubId: string, messageIds: string[], now: Date) => Promise<void>;
  resolveMessageWithResponse: (
    clubId: string,
    messageId: string,
    response: { action: ManagerInboxResponseAction; respondedAt: Date },
  ) => Promise<void>;
  syncGeneratedMessages: (clubId: string, drafts: ManagerInboxDraft[], now: Date) => Promise<void>;
  updatePlayerPromiseStatus: (
    clubId: string,
    promiseId: string,
    status: ManagerPlayerPromiseStatus,
    now: Date,
  ) => Promise<void>;
};
