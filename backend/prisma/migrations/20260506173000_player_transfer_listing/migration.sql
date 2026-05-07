ALTER TABLE "Player"
  ADD COLUMN "isTransferListed" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "askingPriceMinor" INTEGER,
  ADD COLUMN "transferListedAt" TIMESTAMP(3);

CREATE INDEX "Player_isTransferListed_clubId_idx" ON "Player"("isTransferListed", "clubId");
