ALTER TABLE "campaigns" ADD COLUMN "scheduled_at" TIMESTAMP(3);
ALTER TABLE "email_jobs" ADD COLUMN "sequence" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX "email_jobs_campaign_id_sequence_idx" ON "email_jobs"("campaign_id", "sequence");
