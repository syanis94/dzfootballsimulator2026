-- Player general rating and division adaptation state.
ALTER TABLE "Player" ADD COLUMN "overallCurrent" INTEGER NOT NULL DEFAULT 55,
ADD COLUMN "overallBase" INTEGER NOT NULL DEFAULT 55,
ADD COLUMN "agePeakBand" TEXT NOT NULL DEFAULT 'PRIME',
ADD COLUMN "form" INTEGER NOT NULL DEFAULT 50,
ADD COLUMN "adaptationScore" INTEGER NOT NULL DEFAULT 100,
ADD COLUMN "matchesPlayedThisDivisionCycle" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "matchesSincePromotion" INTEGER,
ADD COLUMN "ratingTrendTags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

WITH player_scores AS (
  SELECT
    "id",
    LEAST(
      100,
      GREATEST(
        0,
        ROUND((
          "agility" + "crossing" + "decisions" + "dribbling" + "finishing" +
          "handling" + "heading" + "leadership" + "pace" + "passing" +
          "positioning" + "reflexes" + "setPieces" + "stamina" + "strength" +
          "tackling" + "technique" + "vision" + "workRate"
        ) / 19.0)
      )
    )::INTEGER AS "overall"
  FROM "Player"
)
UPDATE "Player"
SET
  "overallCurrent" = LEAST("Player"."potential", player_scores."overall"),
  "overallBase" = LEAST("Player"."potential", player_scores."overall"),
  "agePeakBand" = CASE
    WHEN "Player"."age" <= 24 THEN 'DEVELOPING'
    WHEN "Player"."age" <= 29 THEN 'PRIME'
    WHEN "Player"."age" <= 33 THEN 'LATE_PRIME'
    ELSE 'DECLINING'
  END
FROM player_scores
WHERE "Player"."id" = player_scores."id";

-- Club finance, sponsor, stadium, and pressure state.
ALTER TABLE "Club" ADD COLUMN "monthlyRevenueBase" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "monthlySalaryBill" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "sponsorTier" TEXT NOT NULL DEFAULT 'LOCAL',
ADD COLUMN "sponsorMonthlyIncomeMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "sponsorExpiresAt" TIMESTAMP(3),
ADD COLUMN "stadiumCapacity" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "stadiumMaintenanceCostMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "stadiumTicketPriceMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "stadiumAvgAttendanceRate" DOUBLE PRECISION NOT NULL DEFAULT 0.35,
ADD COLUMN "stadiumConcessionRate" DOUBLE PRECISION NOT NULL DEFAULT 0.1,
ADD COLUMN "payrollPressureCycles" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "transferPressure" INTEGER NOT NULL DEFAULT 0;

UPDATE "Club"
SET "monthlySalaryBill" = COALESCE((
  SELECT SUM("PlayerContract"."salaryMinor")
  FROM "Player"
  INNER JOIN "PlayerContract" ON "PlayerContract"."playerId" = "Player"."id"
  WHERE "Player"."clubId" = "Club"."id"
), 0);

UPDATE "Club"
SET "budgetMinor" = GREATEST("budgetMinor", ROUND("monthlySalaryBill" * 1.2)::INTEGER);

WITH club_levels AS (
  SELECT
    "Club"."id",
    COALESCE("Division"."level"::TEXT, 'WILAYA') AS "level"
  FROM "Club"
  LEFT JOIN "Division" ON "Division"."id" = "Club"."divisionId"
)
UPDATE "Club"
SET
  "monthlyRevenueBase" = CASE
    WHEN club_levels."level" IN ('D1', 'NATIONAL1') THEN 400000
    WHEN club_levels."level" IN ('D2', 'NATIONAL2') THEN 220000
    WHEN club_levels."level" IN ('NATIONAL3', 'SECTOR') THEN 120000
    WHEN club_levels."level" = 'REGIONAL' THEN 45000
    ELSE 20000
  END,
  "sponsorTier" = CASE
    WHEN club_levels."level" IN ('D1', 'NATIONAL1') THEN 'NATIONAL_GOLD'
    WHEN club_levels."level" IN ('D2', 'NATIONAL2') THEN 'NATIONAL_SILVER'
    WHEN club_levels."level" IN ('NATIONAL3', 'SECTOR') THEN 'NATIONAL_BRONZE'
    WHEN club_levels."level" = 'REGIONAL' THEN 'REGIONAL'
    ELSE 'LOCAL'
  END,
  "sponsorMonthlyIncomeMinor" = CASE
    WHEN club_levels."level" IN ('D1', 'NATIONAL1') THEN 900000
    WHEN club_levels."level" IN ('D2', 'NATIONAL2') THEN 450000
    WHEN club_levels."level" IN ('NATIONAL3', 'SECTOR') THEN 250000
    WHEN club_levels."level" = 'REGIONAL' THEN 90000
    ELSE 35000
  END,
  "sponsorExpiresAt" = TIMESTAMP '2030-06-30 00:00:00',
  "stadiumCapacity" = CASE
    WHEN club_levels."level" IN ('D1', 'NATIONAL1') THEN 18000
    WHEN club_levels."level" IN ('D2', 'NATIONAL2') THEN 10000
    WHEN club_levels."level" IN ('NATIONAL3', 'SECTOR') THEN 6000
    WHEN club_levels."level" = 'REGIONAL' THEN 3000
    ELSE 1500
  END,
  "stadiumMaintenanceCostMinor" = CASE
    WHEN club_levels."level" IN ('D1', 'NATIONAL1') THEN 280000
    WHEN club_levels."level" IN ('D2', 'NATIONAL2') THEN 150000
    WHEN club_levels."level" IN ('NATIONAL3', 'SECTOR') THEN 80000
    WHEN club_levels."level" = 'REGIONAL' THEN 35000
    ELSE 15000
  END,
  "stadiumTicketPriceMinor" = CASE
    WHEN club_levels."level" IN ('D1', 'NATIONAL1') THEN 650
    WHEN club_levels."level" IN ('D2', 'NATIONAL2') THEN 450
    WHEN club_levels."level" IN ('NATIONAL3', 'SECTOR') THEN 320
    WHEN club_levels."level" = 'REGIONAL' THEN 220
    ELSE 150
  END,
  "stadiumAvgAttendanceRate" = CASE
    WHEN club_levels."level" IN ('D1', 'NATIONAL1') THEN 0.65
    WHEN club_levels."level" IN ('D2', 'NATIONAL2') THEN 0.55
    WHEN club_levels."level" IN ('NATIONAL3', 'SECTOR') THEN 0.48
    WHEN club_levels."level" = 'REGIONAL' THEN 0.42
    ELSE 0.35
  END,
  "stadiumConcessionRate" = CASE
    WHEN club_levels."level" IN ('D1', 'NATIONAL1') THEN 0.16
    WHEN club_levels."level" IN ('D2', 'NATIONAL2') THEN 0.14
    WHEN club_levels."level" IN ('NATIONAL3', 'SECTOR') THEN 0.12
    WHEN club_levels."level" = 'REGIONAL' THEN 0.10
    ELSE 0.08
  END
FROM club_levels
WHERE "Club"."id" = club_levels."id";
