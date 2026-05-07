-- Backfill columns added after the original friends social migration had already
-- been applied on some local databases.
ALTER TABLE "FriendlyChallenge"
  ADD COLUMN IF NOT EXISTS "scheduledAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "venue" TEXT NOT NULL DEFAULT 'HOME',
  ADD COLUMN IF NOT EXISTS "fixtureId" TEXT;

CREATE INDEX IF NOT EXISTS "FriendlyChallenge_fixtureId_idx" ON "FriendlyChallenge"("fixtureId");
