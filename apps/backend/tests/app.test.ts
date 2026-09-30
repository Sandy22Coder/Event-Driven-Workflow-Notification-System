import { describe, expect, it } from "vitest";
import { AppError } from "../src/utils/app-error.js";

describe("application foundation", () => {
  it("models typed application errors", () => {
    const error = new AppError(400, "VALIDATION_ERROR", "Invalid input");
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe("VALIDATION_ERROR");
  });
});
