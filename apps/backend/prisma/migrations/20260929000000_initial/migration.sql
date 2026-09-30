CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED');
CREATE TYPE "EmailJobStatus" AS ENUM ('QUEUED', 'DELAYED', 'PROCESSING', 'SENT', 'FAILED', 'RATE_LIMITED');

CREATE TABLE "users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "google_id" TEXT, "name" TEXT NOT NULL, "email" TEXT NOT NULL,
  "avatar_url" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "campaigns" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "user_id" UUID NOT NULL, "name" TEXT NOT NULL, "subject" TEXT NOT NULL,
  "body" TEXT NOT NULL, "start_time" TIMESTAMP(3), "delay_ms" INTEGER NOT NULL DEFAULT 1000, "hourly_limit" INTEGER NOT NULL DEFAULT 100,
  "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT', "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "senders" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "user_id" UUID NOT NULL, "name" TEXT NOT NULL, "email" TEXT NOT NULL,
  "smtp_host" TEXT NOT NULL, "smtp_port" INTEGER NOT NULL, "smtp_username" TEXT NOT NULL, "smtp_password" TEXT NOT NULL,
  "hourly_limit" INTEGER NOT NULL DEFAULT 100, "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "senders_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "email_jobs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "campaign_id" UUID NOT NULL, "sender_id" UUID NOT NULL, "recipient" TEXT NOT NULL,
  "subject" TEXT NOT NULL, "body" TEXT NOT NULL, "scheduled_at" TIMESTAMP(3) NOT NULL, "sent_at" TIMESTAMP(3),
  "status" "EmailJobStatus" NOT NULL DEFAULT 'QUEUED', "attempts" INTEGER NOT NULL DEFAULT 0, "bull_job_id" TEXT,
  "idempotency_key" TEXT NOT NULL, "message_id" TEXT, "error" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "email_jobs_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "slack_integrations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "user_id" UUID NOT NULL, "access_token" TEXT NOT NULL, "team_id" TEXT NOT NULL,
  "team_name" TEXT, "channel_id" TEXT, "channel_name" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "slack_integrations_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "queue_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "email_job_id" UUID NOT NULL, "event_type" TEXT NOT NULL, "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "queue_events_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "campaigns_user_id_idx" ON "campaigns"("user_id");
CREATE INDEX "campaigns_status_start_time_idx" ON "campaigns"("status", "start_time");
CREATE UNIQUE INDEX "senders_user_id_email_key" ON "senders"("user_id", "email");
CREATE INDEX "senders_user_id_idx" ON "senders"("user_id");
CREATE UNIQUE INDEX "email_jobs_bull_job_id_key" ON "email_jobs"("bull_job_id");
CREATE UNIQUE INDEX "email_jobs_idempotency_key_key" ON "email_jobs"("idempotency_key");
CREATE INDEX "email_jobs_recipient_idx" ON "email_jobs"("recipient");
CREATE INDEX "email_jobs_status_scheduled_at_idx" ON "email_jobs"("status", "scheduled_at");
CREATE INDEX "email_jobs_campaign_id_idx" ON "email_jobs"("campaign_id");
CREATE INDEX "email_jobs_sender_id_idx" ON "email_jobs"("sender_id");
CREATE UNIQUE INDEX "slack_integrations_user_id_team_id_key" ON "slack_integrations"("user_id", "team_id");
CREATE INDEX "slack_integrations_user_id_idx" ON "slack_integrations"("user_id");
CREATE INDEX "queue_events_email_job_id_created_at_idx" ON "queue_events"("email_job_id", "created_at");
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "senders" ADD CONSTRAINT "senders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "email_jobs" ADD CONSTRAINT "email_jobs_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "email_jobs" ADD CONSTRAINT "email_jobs_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "senders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "slack_integrations" ADD CONSTRAINT "slack_integrations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "queue_events" ADD CONSTRAINT "queue_events_email_job_id_fkey" FOREIGN KEY ("email_job_id") REFERENCES "email_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
