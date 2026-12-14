-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'CONTACTED', 'EVALUATING', 'PROPOSAL_SENT', 'CLOSED');

-- AlterTable
ALTER TABLE "lead_submissions"
ADD COLUMN "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
ADD COLUMN "admin_notes" TEXT,
ADD COLUMN "assigned_to" TEXT;

-- CreateIndex
CREATE INDEX "lead_submissions_status_created_at_idx" ON "lead_submissions"("status", "created_at");
