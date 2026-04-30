-- CreateEnum
CREATE TYPE "TacticFormation" AS ENUM ('FOUR_FOUR_TWO', 'FOUR_THREE_THREE', 'FOUR_TWO_THREE_ONE', 'THREE_FIVE_TWO', 'FIVE_THREE_TWO');

-- CreateEnum
CREATE TYPE "TacticalMentality" AS ENUM ('DEFENSIVE', 'BALANCED', 'ATTACKING');

-- CreateEnum
CREATE TYPE "TacticalPressing" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "TacticalTempo" AS ENUM ('SLOW', 'NORMAL', 'FAST');

-- CreateEnum
CREATE TYPE "TacticalWidth" AS ENUM ('NARROW', 'BALANCED', 'WIDE');

-- CreateEnum
CREATE TYPE "DefensiveLine" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "PassingStyle" AS ENUM ('SHORT', 'MIXED', 'DIRECT');

-- CreateEnum
CREATE TYPE "MarkingInstruction" AS ENUM ('ZONAL', 'NORMAL', 'TIGHT');

-- CreateEnum
CREATE TYPE "PlayerPressingInstruction" AS ENUM ('CONSERVE', 'NORMAL', 'INTENSE');

-- CreateEnum
CREATE TYPE "RunsInstruction" AS ENUM ('NO', 'BALANCED', 'YES');

-- CreateEnum
CREATE TYPE "PassingRiskInstruction" AS ENUM ('SAFE', 'BALANCED', 'RISKY');

-- CreateEnum
CREATE TYPE "ShootingInstruction" AS ENUM ('RARE', 'NORMAL', 'FREQUENT');

-- CreateEnum
CREATE TYPE "SupportInstruction" AS ENUM ('DEFEND', 'BALANCED', 'ATTACK');

-- CreateTable
CREATE TABLE "Tactic" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "formation" "TacticFormation" NOT NULL DEFAULT 'FOUR_THREE_THREE',
    "mentality" "TacticalMentality" NOT NULL DEFAULT 'BALANCED',
    "pressing" "TacticalPressing" NOT NULL DEFAULT 'HIGH',
    "tempo" "TacticalTempo" NOT NULL DEFAULT 'NORMAL',
    "width" "TacticalWidth" NOT NULL DEFAULT 'WIDE',
    "defensiveLine" "DefensiveLine" NOT NULL DEFAULT 'MEDIUM',
    "passingStyle" "PassingStyle" NOT NULL DEFAULT 'SHORT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tactic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TacticSlot" (
    "id" TEXT NOT NULL,
    "tacticId" TEXT NOT NULL,
    "playerId" TEXT,
    "slotKey" TEXT NOT NULL,
    "position" "PlayerPosition" NOT NULL,
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TacticSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TacticPlayerInstruction" (
    "id" TEXT NOT NULL,
    "tacticId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "marking" "MarkingInstruction" NOT NULL DEFAULT 'NORMAL',
    "pressing" "PlayerPressingInstruction" NOT NULL DEFAULT 'NORMAL',
    "runs" "RunsInstruction" NOT NULL DEFAULT 'BALANCED',
    "passes" "PassingRiskInstruction" NOT NULL DEFAULT 'BALANCED',
    "shooting" "ShootingInstruction" NOT NULL DEFAULT 'NORMAL',
    "support" "SupportInstruction" NOT NULL DEFAULT 'BALANCED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TacticPlayerInstruction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Tactic_formation_idx" ON "Tactic"("formation");

-- CreateIndex
CREATE UNIQUE INDEX "Tactic_clubId_key" ON "Tactic"("clubId");

-- CreateIndex
CREATE INDEX "TacticSlot_playerId_idx" ON "TacticSlot"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "TacticSlot_tacticId_slotKey_key" ON "TacticSlot"("tacticId", "slotKey");

-- CreateIndex
CREATE UNIQUE INDEX "TacticSlot_tacticId_playerId_key" ON "TacticSlot"("tacticId", "playerId");

-- CreateIndex
CREATE INDEX "TacticPlayerInstruction_playerId_idx" ON "TacticPlayerInstruction"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "TacticPlayerInstruction_tacticId_playerId_key" ON "TacticPlayerInstruction"("tacticId", "playerId");

-- AddForeignKey
ALTER TABLE "Tactic" ADD CONSTRAINT "Tactic_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TacticSlot" ADD CONSTRAINT "TacticSlot_tacticId_fkey" FOREIGN KEY ("tacticId") REFERENCES "Tactic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TacticSlot" ADD CONSTRAINT "TacticSlot_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TacticPlayerInstruction" ADD CONSTRAINT "TacticPlayerInstruction_tacticId_fkey" FOREIGN KEY ("tacticId") REFERENCES "Tactic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TacticPlayerInstruction" ADD CONSTRAINT "TacticPlayerInstruction_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
