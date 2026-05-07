CREATE TYPE "TransferNegotiationKind" AS ENUM (
  'TRANSFER',
  'FREE_AGENT',
  'CONTRACT_RENEWAL'
);

CREATE TYPE "TransferNegotiationStage" AS ENUM (
  'CLUB',
  'PLAYER',
  'COMPLETED'
);

CREATE TYPE "TransferNegotiationStatus" AS ENUM (
  'WAITING_CLUB',
  'CLUB_COUNTERED',
  'WAITING_PLAYER',
  'PLAYER_COUNTERED',
  'ACCEPTED',
  'REJECTED',
  'CANCELLED',
  'EXPIRED'
);

CREATE TYPE "TransferNegotiationActor" AS ENUM (
  'BUYER_MANAGER',
  'SELLER_CLUB',
  'PLAYER_AGENT',
  'SYSTEM'
);

CREATE TYPE "TransferNegotiationDecision" AS ENUM (
  'OFFER',
  'ACCEPT',
  'COUNTER',
  'REJECT',
  'WALK_AWAY',
  'CANCEL'
);

CREATE TYPE "TransferSquadRole" AS ENUM (
  'BACKUP',
  'PROSPECT',
  'ROTATION',
  'IMPORTANT',
  'KEY_PLAYER'
);

CREATE TABLE "TransferNegotiation" (
  "id" TEXT NOT NULL,
  "kind" "TransferNegotiationKind" NOT NULL,
  "stage" "TransferNegotiationStage" NOT NULL,
  "status" "TransferNegotiationStatus" NOT NULL,
  "buyerClubId" TEXT NOT NULL,
  "sellerClubId" TEXT,
  "playerId" TEXT NOT NULL,
  "exchangePlayerId" TEXT,
  "seasonId" TEXT,
  "transferFeeMinor" INTEGER NOT NULL DEFAULT 0,
  "cashAddonMinor" INTEGER NOT NULL DEFAULT 0,
  "years" INTEGER,
  "salaryMinor" INTEGER,
  "signingBonusMinor" INTEGER NOT NULL DEFAULT 0,
  "releaseClauseMinor" INTEGER,
  "role" "TransferSquadRole",
  "round" INTEGER NOT NULL DEFAULT 0,
  "patience" INTEGER NOT NULL DEFAULT 100,
  "responseDueAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "acceptedAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "TransferNegotiation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TransferNegotiationOffer" (
  "id" TEXT NOT NULL,
  "negotiationId" TEXT NOT NULL,
  "actor" "TransferNegotiationActor" NOT NULL,
  "decision" "TransferNegotiationDecision" NOT NULL,
  "message" TEXT NOT NULL,
  "transferFeeMinor" INTEGER NOT NULL DEFAULT 0,
  "cashAddonMinor" INTEGER NOT NULL DEFAULT 0,
  "exchangePlayerId" TEXT,
  "years" INTEGER,
  "salaryMinor" INTEGER,
  "signingBonusMinor" INTEGER NOT NULL DEFAULT 0,
  "releaseClauseMinor" INTEGER,
  "role" "TransferSquadRole",
  "acceptanceScore" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "TransferNegotiationOffer_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TransferNegotiation_buyerClubId_status_updatedAt_idx"
  ON "TransferNegotiation"("buyerClubId", "status", "updatedAt");
CREATE INDEX "TransferNegotiation_sellerClubId_status_updatedAt_idx"
  ON "TransferNegotiation"("sellerClubId", "status", "updatedAt");
CREATE INDEX "TransferNegotiation_playerId_status_idx"
  ON "TransferNegotiation"("playerId", "status");
CREATE INDEX "TransferNegotiation_responseDueAt_idx"
  ON "TransferNegotiation"("responseDueAt");
CREATE INDEX "TransferNegotiationOffer_negotiationId_createdAt_idx"
  ON "TransferNegotiationOffer"("negotiationId", "createdAt");
CREATE INDEX "TransferNegotiationOffer_actor_decision_idx"
  ON "TransferNegotiationOffer"("actor", "decision");

ALTER TABLE "TransferNegotiation"
  ADD CONSTRAINT "TransferNegotiation_buyerClubId_fkey"
  FOREIGN KEY ("buyerClubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TransferNegotiation"
  ADD CONSTRAINT "TransferNegotiation_sellerClubId_fkey"
  FOREIGN KEY ("sellerClubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "TransferNegotiation"
  ADD CONSTRAINT "TransferNegotiation_playerId_fkey"
  FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TransferNegotiation"
  ADD CONSTRAINT "TransferNegotiation_exchangePlayerId_fkey"
  FOREIGN KEY ("exchangePlayerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "TransferNegotiation"
  ADD CONSTRAINT "TransferNegotiation_seasonId_fkey"
  FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "TransferNegotiationOffer"
  ADD CONSTRAINT "TransferNegotiationOffer_negotiationId_fkey"
  FOREIGN KEY ("negotiationId") REFERENCES "TransferNegotiation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
