# API Reference

All `/api` routes return `{ "success": true, "data": ... }` on success. Browser routes except OAuth callbacks require the HttpOnly session cookie created by Google login.

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/auth/google` | GET | Starts Google OAuth. |
| `/api/auth/google/callback` | GET | Completes Google OAuth. |
| `/api/auth/me` | GET | Returns the current user. |
| `/api/auth/logout` | POST | Clears the session. |
| `/api/campaigns` | POST/GET | Creates or lists campaigns. |
| `/api/campaigns/:id` | GET | Reads an owned campaign. |
| `/api/campaigns/:id/schedule` | POST | Accepts `senderId` and validated `recipients`, then persists and queues individual jobs. |
| `/api/leads/parse` | POST | Accepts `{ content, format: "csv" | "text" }` and returns normalized preview/counts. |
| `/api/emails/scheduled` | GET | Lists active/deferred jobs. |
| `/api/emails/sent` | GET | Lists sent/failed jobs. |
| `/api/emails/:id` | GET | Reads an owned email job and queue events. |
| `/api/emails/search` | GET | Elasticsearch recipient/subject search, optionally `q`, `status`, and `page`. |
| `/api/senders` | POST | Creates an owned sender from `name`, `email`, SMTP settings, and a positive `hourlyLimit`. Passwords are never returned; duplicate user/email pairs return `409 CONFLICT`. |
| `/api/senders` | GET | Lists safe sender metadata. |
| `/api/senders/:id/health` | GET | Shows current Redis-window usage/capacity. |
| `/api/queue/stats` | GET | Returns BullMQ waiting/delayed/active/completed/failed counts. |
| `/api/integrations/slack/*` | GET/POST | Connect, inspect, callback, or disconnect Slack. The Slack app must enable Incoming Webhooks; OAuth requests `chat:write incoming-webhook` so rate-limit notifications have a selected channel. |

Validation errors use `INVALID_REQUEST`; missing authentication uses `UNAUTHORIZED`; cross-user data is hidden as `NOT_FOUND`.
