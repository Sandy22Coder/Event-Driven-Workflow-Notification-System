import { describe, expect, it } from "vitest";
import { hourWindow, nextWindow } from "../src/services/rate-limit.service.js";

describe("UTC hourly windows", () => {
  it("rounds down and calculates the next window deterministically", () => {
    const now = new Date("2026-09-30T15:42:09.000Z");
    expect(hourWindow(now).toISOString()).toBe("2026-09-30T15:00:00.000Z");
    expect(nextWindow(now).toISOString()).toBe("2026-09-30T16:00:00.000Z");
  });
});
