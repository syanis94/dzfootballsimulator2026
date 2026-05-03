-- Club finance controls for sponsor, ticketing, match bonuses and seasonal salary settlement.
ALTER TABLE "Club"
ADD COLUMN "championshipTicketPriceMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "wilayaCupTicketPriceMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "algeriaCupTicketPriceMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "matchWinBonusMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "matchDrawBonusMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastSalarySettlementSeasonId" TEXT;

-- Accounting ledger. Positive amounts are revenue, negative amounts are expenses.
CREATE TABLE "FinanceTransaction" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "seasonId" TEXT,
    "fixtureId" TEXT,
    "type" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceTransaction_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FinanceTransaction_clubId_createdAt_idx" ON "FinanceTransaction"("clubId", "createdAt");
CREATE INDEX "FinanceTransaction_clubId_type_createdAt_idx" ON "FinanceTransaction"("clubId", "type", "createdAt");
CREATE INDEX "FinanceTransaction_seasonId_idx" ON "FinanceTransaction"("seasonId");
CREATE INDEX "FinanceTransaction_fixtureId_idx" ON "FinanceTransaction"("fixtureId");

ALTER TABLE "FinanceTransaction" ADD CONSTRAINT "FinanceTransaction_clubId_fkey"
FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FinanceTransaction" ADD CONSTRAINT "FinanceTransaction_seasonId_fkey"
FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE SET NULL ON UPDATE CASCADE;
