UPDATE "Fixture" AS fixture
SET "competitionType" = 'WILAYA_CUP'
FROM "Division" AS division
WHERE fixture."divisionId" = division.id
  AND fixture."competitionType" = 'REGIONAL_CUP'
  AND division.level = 'WILAYA';

UPDATE "Fixture" AS fixture
SET "competitionType" = 'SECTOR_CUP'
FROM "Division" AS division
WHERE fixture."divisionId" = division.id
  AND fixture."competitionType" = 'REGIONAL_CUP'
  AND division.level = 'SECTOR';
