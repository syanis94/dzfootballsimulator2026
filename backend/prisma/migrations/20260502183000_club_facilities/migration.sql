CREATE TYPE "ClubFacilityType" AS ENUM ('STADIUM', 'INFIRMARY', 'TRAINING_CENTER', 'ACADEMY');

CREATE TABLE "ClubFacility" (
  "id" TEXT NOT NULL,
  "clubId" TEXT NOT NULL,
  "type" "ClubFacilityType" NOT NULL,
  "level" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ClubFacility_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClubFacility_clubId_type_key" ON "ClubFacility"("clubId", "type");
CREATE INDEX "ClubFacility_clubId_idx" ON "ClubFacility"("clubId");

ALTER TABLE "ClubFacility"
ADD CONSTRAINT "ClubFacility_clubId_fkey"
FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
