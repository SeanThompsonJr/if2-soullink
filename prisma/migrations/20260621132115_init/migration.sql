-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "pushToken" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Mon" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "slot" INTEGER NOT NULL,
    "isFused" BOOLEAN NOT NULL DEFAULT false,
    "headId" INTEGER NOT NULL,
    "bodyId" INTEGER,
    "variant" TEXT,
    "nickname" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'alive',
    "updatedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Mon_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SoulLink" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "monAId" TEXT NOT NULL,
    "monBId" TEXT NOT NULL,
    "sharedName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'alive',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SoulLink_monAId_fkey" FOREIGN KEY ("monAId") REFERENCES "Mon" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SoulLink_monBId_fkey" FOREIGN KEY ("monBId") REFERENCES "Mon" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_pushToken_key" ON "User"("pushToken");

-- CreateIndex
CREATE INDEX "Mon_userId_idx" ON "Mon"("userId");
