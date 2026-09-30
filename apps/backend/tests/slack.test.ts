import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";

const findFirst = vi.fn();
const upsert = vi.fn();
const redisSet = vi.fn();
const warn = vi.fn();
vi.mock("../src/config/env.js", () => ({ config: { environment: "test", frontendUrl: "http://localhost:3000", oauth: { slack: { clientId: "client", clientSecret: "secret", redirectUri: "http://localhost:4000/api/integrations/slack/callback" } } } }));
vi.mock("../src/config/prisma.js", () => ({ prisma: { slackIntegration: { findFirst, upsert } } }));
vi.mock("../src/config/redis.js", () => ({ createRedisConnection: () => ({ set: redisSet }) }));
vi.mock("../src/config/logger.js", () => ({ logger: { warn } }));

const { slackConnect, slackCallback } = await import("../src/controllers/slack.controller.js");
const { notifyHourlyLimit } = await import("../src/integrations/slack.service.js");

const response = () => {
  const result = { location: "" };
  const res = { cookie: vi.fn(() => res), clearCookie: vi.fn(() => res), redirect: vi.fn((location: string) => { result.location = location; return res; }) };
  return { res: res as unknown as Response, result };
};

describe("Slack OAuth and notifications", () => {
  beforeEach(() => { vi.clearAllMocks(); redisSet.mockResolvedValue("OK"); });

  it("requests chat and incoming webhook scopes", () => {
    const { res, result } = response(); const next = vi.fn();
    slackConnect({ userId: "user-id" } as unknown as Request, res, next);
    expect(new URL(result.location).searchParams.get("scope")).toBe("chat:write incoming-webhook");
  });

  it("persists the incoming webhook channel returned by OAuth", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true, access_token: "token", team: { id: "team", name: "Team" }, incoming_webhook: { channel_id: "C123", channel: "#alerts" } }) }));
    const { res } = response(); const next = vi.fn();
    await slackCallback({ cookies: { slack_oauth_state: "user-id:state" }, query: { state: "state", code: "code" } } as unknown as Request, res, next);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ create: expect.objectContaining({ channelId: "C123", channelName: "#alerts" }) }));
  });

  it("stores a successful OAuth integration even when no channel is returned", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true, access_token: "token", team: { id: "team", name: "Team" } }) }));
    const { res } = response(); await slackCallback({ cookies: { slack_oauth_state: "user-id:state" }, query: { state: "state", code: "code" } } as unknown as Request, res, vi.fn());
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ create: expect.objectContaining({ channelId: undefined }) }));
    expect(warn).toHaveBeenCalled();
  });

  it("posts notifications to a configured channel", async () => {
    findFirst.mockResolvedValue({ id: "integration", teamId: "team", channelId: "C123", accessToken: "token" });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ ok: true }) }); vi.stubGlobal("fetch", fetchMock);
    await notifyHourlyLimit("user", "sales@example.com", 10, new Date("2026-10-01T00:00:00Z"));
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({ channel: "C123" });
  });

  it("warns for Slack ok:false and silently skips no integration", async () => {
    findFirst.mockResolvedValueOnce({ id: "integration", teamId: "team", channelId: "C123", accessToken: "token" });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ ok: false, error: "channel_not_found" }) }));
    await notifyHourlyLimit("user", "sales@example.com", 10, new Date("2026-10-01T01:00:00Z"));
    expect(warn).toHaveBeenCalledWith(expect.objectContaining({ slackError: "channel_not_found" }), expect.any(String));
    findFirst.mockResolvedValueOnce(null); warn.mockClear();
    await expect(notifyHourlyLimit("user", "sales@example.com", 10, new Date("2026-10-01T02:00:00Z"))).resolves.toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });
});
