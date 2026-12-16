-- AlterTable
ALTER TABLE "User" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'TRUSTED';

-- The original seeded account becomes the admin
UPDATE "User" SET "role" = 'ADMIN' WHERE "username" = 'admin';

-- If the admin was renamed before this migration, promote the oldest account instead
UPDATE "User" SET "role" = 'ADMIN'
WHERE "id" = (SELECT "id" FROM "User" ORDER BY "createdAt" ASC LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM "User" WHERE "role" = 'ADMIN');
