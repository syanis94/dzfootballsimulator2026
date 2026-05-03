-- Persistent generated boost inventory for each managed club.
CREATE TABLE "ClubBoostBalance" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "pending" INTEGER NOT NULL DEFAULT 0,
    "lastGeneratedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClubBoostBalance_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClubBoostBalance_clubId_type_key" ON "ClubBoostBalance"("clubId", "type");
CREATE INDEX "ClubBoostBalance_clubId_idx" ON "ClubBoostBalance"("clubId");

ALTER TABLE "ClubBoostBalance" ADD CONSTRAINT "ClubBoostBalance_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
