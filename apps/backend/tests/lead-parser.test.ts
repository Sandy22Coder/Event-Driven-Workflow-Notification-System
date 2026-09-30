import { describe, expect, it } from "vitest";
import { parseLeads } from "../src/services/lead-parser.service.js";

describe("lead parser", () => {
  it("normalizes, validates, and deduplicates recipients", () => {
    const result = parseLeads("Email\nA@Example.com\na@example.com\ninvalid", "csv");
    expect(result.validEmails).toEqual(["a@example.com"]);
    expect(result.duplicates).toBe(1);
    expect(result.invalid).toBe(1);
  });
});
