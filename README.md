# ReachInbox Foundation

Phase 1 foundation for the ReachInbox / Outbox Labs internship assignment. It establishes a runnable, extensible platform without implementing email delivery, scheduling, OAuth flows, search behavior, rate limiting, or the final dashboard.

## Stack

- Next.js, TypeScript, Tailwind CSS
- Express, TypeScript, Prisma, PostgreSQL
- Redis, BullMQ, Bull Board
- Elasticsearch
- Docker Compose

## Repository layout

```
apps/frontend    Next.js application shell
apps/backend     Express API, Prisma schema, queue and worker boundaries
docker/          Reserved for Docker support files
docs/            Architecture decisions
```

## Prerequisites

Node.js 22+, npm 10+, and Docker Desktop.

## Setup

1. Copy `.env.example` to `.env` and replace the development secrets.
2. Install packages with `npm install`.
3. Start infrastructure with `npm run docker:up`.
4. Generate Prisma Client with `npm run db:generate`.
5. Apply the initial migration with `npm run db:migrate`.

## Run locally

Use separate terminals:

```
npm run dev:backend
npm run dev:worker
npm run dev:frontend
```

The frontend is at `http://localhost:3000`, API health is at `http://localhost:4000/health`, and the Bull Board dashboard is at `http://localhost:4000/admin/queues`.

## Validation commands

```
npm run typecheck
npm run test
npm run build
npm run smoke
```

`npm run smoke` requires the Docker services and database migration to be running. Prisma commands are available through `npm run db:generate`, `npm run db:migrate`, and `npm run db:studio`.

## Scope

Phase 1 implements the monorepo, infrastructure, Prisma schema/migration, configuration, API and worker boundaries, dependency health checks, Bull Board, minimal frontend shell, tests, and architecture documentation.

Phase 2 will add the delivery engine and integrations. Phase 3 will add the finished product UI. See [architecture documentation](docs/ARCHITECTURE.md) for the deliberate boundaries.
