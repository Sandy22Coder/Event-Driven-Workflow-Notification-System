export type HealthResponse = { status: "ok" | "degraded"; services: Record<string, "ok" | "unavailable"> };
