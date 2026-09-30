/*
  Warnings:

  - You are about to drop the column `hourly_limit` on the `campaigns` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "campaigns" DROP COLUMN "hourly_limit",
ADD COLUMN     "hourlyLimit" INTEGER NOT NULL DEFAULT 100,
ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "email_jobs" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "queue_events" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "senders" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "slack_integrations" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "id" DROP DEFAULT;
