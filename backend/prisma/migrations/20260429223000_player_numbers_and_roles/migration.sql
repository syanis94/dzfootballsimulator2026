-- AlterTable
ALTER TABLE "Player" ADD COLUMN "jerseyNumber" INTEGER;

-- CreateTable
CREATE TABLE "ClubPlayerRoles" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "captainId" TEXT,
    "longFreeKickTakerId" TEXT,
    "shortFreeKickTakerId" TEXT,
    "leftCornerTakerId" TEXT,
    "rightCornerTakerId" TEXT,
    "penaltyTakerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClubPlayerRoles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Player_clubId_jerseyNumber_key" ON "Player"("clubId", "jerseyNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ClubPlayerRoles_clubId_key" ON "ClubPlayerRoles"("clubId");

-- AddForeignKey
ALTER TABLE "ClubPlayerRoles" ADD CONSTRAINT "ClubPlayerRoles_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
