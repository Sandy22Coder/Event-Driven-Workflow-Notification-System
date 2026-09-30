import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../src/utils/app-error.js";

const createSenderMock = vi.fn();
vi.mock("../src/services/sender.service.js", () => ({ createSender: createSenderMock }));

const { createSenderController } = await import("../src/controllers/sender.controller.js");
const { requireAuth } = await import("../src/auth/auth.middleware.js");

const payload = { name: "Sales", email: "sales@example.com", smtpHost: "smtp.ethereal.email", smtpPort: 587, smtpUsername: "user", smtpPassword: "never-return-me", hourlyLimit: 100 };
const response = () => {
  const result = { statusCode: 200, body: undefined as unknown };
  const res = { status: vi.fn((code: number) => { result.statusCode = code; return res; }), json: vi.fn((body: unknown) => { result.body = body; return res; }) };
  return { res: res as unknown as Response, result };
};

describe("POST /api/senders controller", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates an owned sender without exposing its password", async () => {
    createSenderMock.mockResolvedValue({ id: "sender-id", ...payload, smtpPassword: undefined });
    const { res, result } = response(); const next = vi.fn();
    await createSenderController({ body: payload, userId: "user-id" } as unknown as Request, res, next);
    expect(createSenderMock).toHaveBeenCalledWith("user-id", payload);
    expect(result.statusCode).toBe(201);
    expect(JSON.stringify(result.body)).not.toContain("never-return-me");
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects invalid sender input", async () => {
    const { res } = response(); const next = vi.fn();
    await createSenderController({ body: { ...payload, smtpPort: 0 }, userId: "user-id" } as unknown as Request, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400, code: "INVALID_REQUEST" }));
  });

  it("passes duplicate sender conflicts through as 409 errors", async () => {
    createSenderMock.mockRejectedValue(new AppError(409, "CONFLICT", "A sender with this email already exists."));
    const { res } = response(); const next = vi.fn();
    await createSenderController({ body: payload, userId: "user-id" } as unknown as Request, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 409, code: "CONFLICT" }));
  });

  it("requires authentication before reaching the controller", () => {
    const next = vi.fn() as NextFunction;
    requireAuth({ cookies: {} } as unknown as Request, {} as Response, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }));
  });
});
