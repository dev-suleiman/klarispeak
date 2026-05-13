-- CreateEnum
CREATE TYPE "ReportTier" AS ENUM ('COMPACT', 'FULL');

-- AlterTable
ALTER TABLE "AIReport" ADD COLUMN "reportTier" "ReportTier" NOT NULL DEFAULT 'FULL';
