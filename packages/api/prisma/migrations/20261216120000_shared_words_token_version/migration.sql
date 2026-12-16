-- Words no longer belong to a user, so the Word table is redefined without "userId".
-- (SQLite cannot drop a column that is part of a foreign key, so the table is rebuilt.)
-- Existing words keep all their other data.

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Word" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "mikmaq" TEXT NOT NULL,
    "english" TEXT NOT NULL,
    "startMonth" TEXT NOT NULL,
    "imagePath" TEXT NOT NULL,
    "audioPath" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Word" ("audioPath", "createdAt", "english", "id", "imagePath", "mikmaq", "startMonth", "updatedAt") SELECT "audioPath", "createdAt", "english", "id", "imagePath", "mikmaq", "startMonth", "updatedAt" FROM "Word";
DROP TABLE "Word";
ALTER TABLE "new_Word" RENAME TO "Word";
CREATE UNIQUE INDEX "Word_mikmaq_key" ON "Word"("mikmaq");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- Changing a password bumps this number, which signs out every existing session for the account
-- AlterTable
ALTER TABLE "User" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;
