CREATE TYPE "FixtureCompetition" AS ENUM ('CHAMPIONSHIP', 'WILAYA_CUP', 'ALGERIA_CUP');

ALTER TABLE "Fixture"
  ADD COLUMN "competitionType" "FixtureCompetition" NOT NULL DEFAULT 'CHAMPIONSHIP',
  ADD COLUMN "cupRound" INTEGER,
  ADD COLUMN "cupRoundName" TEXT,
  ADD COLUMN "cupTieNumber" INTEGER,
  ADD COLUMN "cupWinnerClubId" TEXT;

CREATE INDEX "Fixture_divisionId_competitionType_cupRound_idx" ON "Fixture"("divisionId", "competitionType", "cupRound");
CREATE INDEX "Fixture_seasonId_competitionType_idx" ON "Fixture"("seasonId", "competitionType");
