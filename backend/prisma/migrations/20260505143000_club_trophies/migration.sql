CREATE TYPE "ClubTrophyType" AS ENUM (
  'CHAMPION_WILAYA',
  'CHAMPION_SECTOR',
  'CHAMPION_REGIONAL',
  'CHAMPION_NATIONAL_3',
  'CHAMPION_NATIONAL_2',
  'CHAMPION_NATIONAL_1',
  'CHAMPION_LIGUE_2',
  'CHAMPION_LIGUE_1',
  'CUP_WILAYA',
  'CUP_REGIONAL',
  'CUP_CENTRE',
  'CUP_EAST',
  'CUP_WEST',
  'CUP_SOUTH',
  'CUP_NORTH',
  'CUP_ALGERIA'
);

CREATE TABLE "ClubTrophy" (
  "id" TEXT NOT NULL,
  "clubId" TEXT NOT NULL,
  "seasonId" TEXT NOT NULL,
  "type" "ClubTrophyType" NOT NULL,
  "wonAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ClubTrophy_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClubTrophy_clubId_seasonId_type_key" ON "ClubTrophy"("clubId", "seasonId", "type");
CREATE INDEX "ClubTrophy_clubId_wonAt_idx" ON "ClubTrophy"("clubId", "wonAt");
CREATE INDEX "ClubTrophy_seasonId_idx" ON "ClubTrophy"("seasonId");
CREATE INDEX "ClubTrophy_type_idx" ON "ClubTrophy"("type");

ALTER TABLE "ClubTrophy"
  ADD CONSTRAINT "ClubTrophy_clubId_fkey"
  FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ClubTrophy"
  ADD CONSTRAINT "ClubTrophy_seasonId_fkey"
  FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE CASCADE ON UPDATE CASCADE;
