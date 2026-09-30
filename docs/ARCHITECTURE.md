# Architecture

## Implemented in Phase 1

The application is an npm-workspaces monorepo with a Next.js frontend and independently runnable Express API and BullMQ worker. Routes are intentionally thin; controllers format HTTP responses, services contain operational boundaries, and repositories are reserved for future persistence logic.

PostgreSQL is the business source of truth. `EmailJob` rows persist lifecycle state and have a unique `idempotencyKey`, so future retry and recovery logic can use a database-enforced identity before interacting with the queue.

```
Next.js frontend
        |
        v
Express API ----> PostgreSQL (business state, idempotency)
        |
        v
BullMQ queue ----> Redis (execution transport)
        |
        v
Dedicated worker ----> Ethereal SMTP (Phase 2)

PostgreSQL email data ----> Elasticsearch (indexing in Phase 2)
Rate-limit events ---------> Slack (notifications in Phase 2)
```

The API exposes `/health`, which probes PostgreSQL, Redis, and Elasticsearch without masking a failed dependency. Bull Board is mounted at `/admin/queues` for live queue observability. The email queue and worker processor exist, but their processor is deliberately a no-op boundary.

Authentication will use Google OAuth with the Express API handling the authorization callback and establishing a secure session/token for the Next.js client. The `User` model and `/api/auth` namespace are in place; no fake login behavior exists. Slack OAuth will live under `/api/integrations/slack/callback`; its production implementation must encrypt stored access tokens at rest.

## Planned for Phase 2

Campaign persistence, lead import, delayed BullMQ jobs, SMTP sending, retries, Redis-backed per-sender and per-tenant rate-limit counters, queue event persistence, Elasticsearch indexing/search, Google OAuth, Slack OAuth, notifications, and restart recovery flows.

Rate limiting will be checked by the worker with Redis counters and durable `EmailJob` state. When a cap is hit, the job will be rescheduled with BullMQ delayed jobs. No cron mechanism is used or planned: delayed jobs and the database state provide durable scheduling and restart recovery.

## Planned for Phase 3

The production dashboard experience: campaign workflows, scheduled and sent views, compose flow, queue monitor UI, integrations, activity, and refined visual states.
