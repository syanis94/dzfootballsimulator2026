-- CreateEnum
CREATE TYPE "FriendshipStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "FriendlyChallengeStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED');

-- AlterTable: Add friendCode and lastActiveAt to User
ALTER TABLE "User" ADD COLUMN "friendCode" TEXT NOT NULL DEFAULT '',
                   ADD COLUMN "lastActiveAt" TIMESTAMP(3);

-- Generate unique friend codes for existing users
UPDATE "User" SET "friendCode" = upper(substring(md5(random()::text || id || gen_random_uuid()::text) from 1 for 8))
WHERE "friendCode" = '';

-- CreateIndex
CREATE UNIQUE INDEX "User_friendCode_key" ON "User"("friendCode");

-- CreateIndex
CREATE INDEX "User_friendCode_idx" ON "User"("friendCode");

-- CreateTable
CREATE TABLE "Friendship" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "status" "FriendshipStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Friendship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FriendMessage" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FriendMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FriendlyChallenge" (
    "id" TEXT NOT NULL,
    "challengerClubId" TEXT NOT NULL,
    "challengedClubId" TEXT NOT NULL,
    "status" "FriendlyChallengeStatus" NOT NULL DEFAULT 'PENDING',
    "scheduledAt" TIMESTAMP(3),
    "venue" TEXT NOT NULL DEFAULT 'HOME',
    "fixtureId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FriendlyChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: Friendship
CREATE UNIQUE INDEX "Friendship_requesterId_receiverId_key" ON "Friendship"("requesterId", "receiverId");
CREATE INDEX "Friendship_receiverId_status_idx" ON "Friendship"("receiverId", "status");
CREATE INDEX "Friendship_requesterId_status_idx" ON "Friendship"("requesterId", "status");

-- CreateIndex: FriendMessage
CREATE INDEX "FriendMessage_senderId_receiverId_createdAt_idx" ON "FriendMessage"("senderId", "receiverId", "createdAt");
CREATE INDEX "FriendMessage_receiverId_readAt_idx" ON "FriendMessage"("receiverId", "readAt");

-- CreateIndex: FriendlyChallenge
CREATE INDEX "FriendlyChallenge_challengedClubId_status_idx" ON "FriendlyChallenge"("challengedClubId", "status");
CREATE INDEX "FriendlyChallenge_fixtureId_idx" ON "FriendlyChallenge"("fixtureId");

-- AddForeignKey
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FriendMessage" ADD CONSTRAINT "FriendMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FriendMessage" ADD CONSTRAINT "FriendMessage_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FriendlyChallenge" ADD CONSTRAINT "FriendlyChallenge_challengerClubId_fkey" FOREIGN KEY ("challengerClubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FriendlyChallenge" ADD CONSTRAINT "FriendlyChallenge_challengedClubId_fkey" FOREIGN KEY ("challengedClubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;
