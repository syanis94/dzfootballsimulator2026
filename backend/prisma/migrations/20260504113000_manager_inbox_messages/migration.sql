CREATE TYPE "ManagerInboxCategory" AS ENUM (
  'CONTRACT',
  'FRIENDLY',
  'NEWS',
  'PLAYER_MORALE',
  'PLAYER_RAISE',
  'PLAYER_STARTING',
  'PRESS',
  'SOCIAL'
);

CREATE TYPE "ManagerInboxPriority" AS ENUM (
  'HIGH',
  'MEDIUM',
  'LOW'
);

CREATE TABLE "ManagerInboxMessage" (
  "id" TEXT NOT NULL,
  "clubId" TEXT NOT NULL,
  "fingerprint" TEXT NOT NULL,
  "category" "ManagerInboxCategory" NOT NULL,
  "priority" "ManagerInboxPriority" NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "actionLabel" TEXT,
  "generatedBy" TEXT NOT NULL DEFAULT 'SYSTEM',
  "metadata" JSONB,
  "readAt" TIMESTAMP(3),
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ManagerInboxMessage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ManagerInboxMessage_clubId_fingerprint_key" ON "ManagerInboxMessage"("clubId", "fingerprint");
CREATE INDEX "ManagerInboxMessage_clubId_resolvedAt_createdAt_idx" ON "ManagerInboxMessage"("clubId", "resolvedAt", "createdAt");
CREATE INDEX "ManagerInboxMessage_clubId_readAt_idx" ON "ManagerInboxMessage"("clubId", "readAt");
CREATE INDEX "ManagerInboxMessage_clubId_category_createdAt_idx" ON "ManagerInboxMessage"("clubId", "category", "createdAt");

ALTER TABLE "ManagerInboxMessage"
ADD CONSTRAINT "ManagerInboxMessage_clubId_fkey"
FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
