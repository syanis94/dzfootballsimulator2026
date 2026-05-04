ALTER TABLE "ClubBoostBalance" ALTER COLUMN "balance" SET DEFAULT 10;

INSERT INTO "ClubBoostBalance" ("id", "clubId", "type", "balance", "pending", "lastGeneratedAt", "createdAt", "updatedAt")
SELECT "Club"."id" || ':boost:' || boost."type", "Club"."id", boost."type", 10, 0, NOW(), NOW(), NOW()
FROM "Club"
CROSS JOIN (VALUES ('ATTRIBUTE'), ('CARE'), ('FATIGUE'), ('MORALE')) AS boost("type")
WHERE "Club"."kind" = 'HUMAN'
ON CONFLICT ("clubId", "type") DO UPDATE
SET "balance" = "ClubBoostBalance"."balance" + 10,
    "lastGeneratedAt" = COALESCE("ClubBoostBalance"."lastGeneratedAt", NOW()),
    "updatedAt" = NOW();
