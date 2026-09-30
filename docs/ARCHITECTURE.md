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

## Implemented in Phase 2

Campaign scheduling creates one PostgreSQL `EmailJob` per recipient in a short transaction, then uses BullMQ `addBulk` to create individually delayed jobs. A persisted `sequence` retains intended order. BullMQ retains delayed jobs across API and worker restarts; no startup scan re-enqueues completed work.

```
Campaign + recipients -> PostgreSQL EmailJob rows -> BullMQ delayed jobs
Worker -> atomic DB claim -> Redis rate/delay reservation -> SMTP -> PostgreSQL SENT -> Elasticsearch
```

Workers claim a job with an `UPDATE ... WHERE status IN (...)` operation. Only the winning worker may call SMTP. This prevents concurrent duplicate processing. SMTP has no universal idempotency key, so a process crash after an SMTP provider accepts a message but before PostgreSQL records `SENT` remains the unavoidable external-side-effect edge case; Ethereal metadata is stored when delivery completes.

Queue IDs are deterministic from the persisted email-job ID and its scheduled time. If a process stops between database persistence and queue insertion, worker startup reconciles only nonterminal jobs whose expected BullMQ ID is absent. Stalled BullMQ work can reclaim `PROCESSING` rows after a worker restart; `SENT` and `FAILED` rows are never re-enqueued.

Recovery queries each matching BullMQ job state. `active`, `waiting`, `delayed`, `prioritized`, and `paused` jobs are left intact. Only a missing, completed, failed, or otherwise non-runnable queue record paired with a nonterminal database row is removed/recreated under the same deterministic ID; the row is moved back to `QUEUED` or `DELAYED`. This prevents stale `PROCESSING` rows without blindly resetting work another worker is actively processing.

Sender limits are shared across all campaigns and apply the minimum of the sender-specific and global limits. Campaign limits are independent counters, so a campaign cannot exceed its own `hourlyLimit` even when its sender still has capacity. Redis evaluates the two counters atomically in the same UTC hour window.

The sender limit uses a UTC fixed-hour key, `sender:<id>:hour:<ISO hour>`. A Redis Lua script increments and checks atomically, sets expiry to the next UTC hour, and decrements a rejected reservation. A second `SET NX PX` lock spaces sender sends across workers. Limit hits mark the durable job `RATE_LIMITED` and enqueue a new delayed job for the next UTC window rather than dropping it.

Google OAuth uses the authorization-code flow and a signed, HttpOnly browser cookie. Slack OAuth uses the same callback pattern and never returns access tokens to clients. Elasticsearch indexing is deliberately secondary: an indexing failure is logged but cannot retry or duplicate SMTP delivery.

## Planned for Phase 3

The production dashboard experience: campaign workflows, scheduled and sent views, compose flow, queue monitor UI, integrations, activity, and refined visual states.
