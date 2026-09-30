# OUTBOX

OUTBOX is a full-stack email operations workspace built for the ReachInbox / Outbox Labs internship assignment. It provides authenticated campaign composition, durable recipient scheduling, SMTP delivery, rate-limit handling, Slack notifications, Elasticsearch search, and a polished operational frontend.

## Highlights

- Google OAuth with signed, HttpOnly session cookies.
- SMTP sender management with safe API responses that never return SMTP passwords.
- Campaign creation, server-side lead parsing, and per-recipient scheduling.
- PostgreSQL-backed `EmailJob` lifecycle state and deterministic BullMQ job IDs.
- Redis-backed global, sender, and campaign hourly limits with delayed rescheduling.
- BullMQ restart recovery that reconciles only recoverable nonterminal jobs.
- SMTP delivery through a dedicated worker with configurable concurrency, delay, retries, and backoff.
- Slack OAuth and non-blocking rate-limit notifications.
- Elasticsearch indexing and authenticated email search. PostgreSQL remains the source of truth.
- Responsive Next.js workspace for overview, scheduled and sent delivery records, campaign composition, senders, and integrations.

## Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS, Lucide icons
- Backend: Express, TypeScript, Zod, Prisma
- Data and queues: PostgreSQL, Redis, BullMQ, Bull Board
- Delivery and integrations: Nodemailer, Google OAuth, Slack OAuth, Elasticsearch
- Local infrastructure: Docker Compose

## Repository Layout

```text
apps/frontend    OUTBOX Next.js product UI
apps/backend     Express API, Prisma schema, BullMQ worker, tests
docs/            API reference and architecture notes
```

## Prerequisites

- Node.js 22+
- npm 10+
- Docker Desktop

## Setup

1. Copy `.env.example` to `.env` and provide the required development secrets and service URLs.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Start PostgreSQL, Redis, and Elasticsearch:

   ```bash
   npm run docker:up
   ```

4. Generate the Prisma client and apply the migration:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

## Run Locally

Start these in separate terminals:

```bash
npm run dev:backend
npm run dev:worker
npm run dev:frontend
```

- Frontend: `http://localhost:3000`
- API health: `http://localhost:4000/health`
- Bull Board: `http://localhost:4000/admin/queues`

The frontend uses cookie-based cross-origin requests to the Express API. `NEXT_PUBLIC_API_URL` defaults to `http://localhost:4000` locally and can be overridden for another environment.

## Product UI

The authenticated OUTBOX workspace includes:

- Google sign-in and sign-out with session-aware routing.
- A live overview driven by queue, sender, Slack, scheduled, and sent-email APIs.
- Scheduled and sent email tables with filters, pagination, stable hover states, status badges, and API-backed job detail drawers.
- A four-step campaign flow for campaign details, lead validation, delivery rules, and scheduling review.
- CSV/text lead intake that validates input through the backend before a campaign can be scheduled.
- Sender setup with SMTP credential submission and live Redis-backed capacity health.
- Slack connection, status, and disconnect controls.
- A responsive editorial UI with a text-only OUTBOX LABS sidebar wordmark, contextual page headers, and reduced-motion support.

## Delivery Behavior

Campaign scheduling persists one `EmailJob` per recipient and enqueues deterministic BullMQ jobs. The worker atomically claims jobs before SMTP delivery, so concurrent workers cannot send the same persisted job twice.

Delayed work survives API and worker restarts. Startup reconciliation checks BullMQ state before recovering nonterminal database jobs, while `SENT` and `FAILED` jobs are never re-enqueued. When a rate limit is reached, the job is marked `RATE_LIMITED` and rescheduled for the next UTC-hour window rather than dropped.

Sender capacity is the lower of the sender-specific and global caps. Campaigns also enforce their own independent `hourlyLimit`. Worker behavior is controlled by:

- `WORKER_CONCURRENCY` (default `5`)
- `MIN_EMAIL_DELAY_MS` (default `1000`)
- `MAX_EMAILS_PER_HOUR_PER_SENDER` (default `100`)
- `EMAIL_MAX_ATTEMPTS` (default `3`)
- `ELASTICSEARCH_REQUEST_TIMEOUT_MS` (default `10000`)

Slack delivery failures and Elasticsearch indexing failures are logged but never retry SMTP, alter the final email-job state, or interrupt email processing.

## OAuth and Integrations

Google OAuth handles user identity and establishes the secure browser session. Slack OAuth requests `chat:write incoming-webhook`; enable Incoming Webhooks in the Slack app before connecting so OUTBOX can store the selected notification channel. Slack access tokens and SMTP passwords are never exposed by API responses.

## Validation

```bash
npm run typecheck
npm run test
npm run build
npm run smoke
```

`npm run smoke` requires the Docker services and database migration. Useful backend-specific commands are:

```bash
npm run prisma:validate --workspace=@reachinbox/backend
npm run prisma:generate --workspace=@reachinbox/backend
npm run test --workspace=@reachinbox/backend
npm run typecheck --workspace=@reachinbox/frontend
npm run build --workspace=@reachinbox/frontend
```

See [API.md](docs/API.md) for the authenticated API contract and [ARCHITECTURE.md](docs/ARCHITECTURE.md) for the delivery and recovery model.
