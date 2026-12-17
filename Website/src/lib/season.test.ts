import { describe, expect, it } from "vitest";
import { seasonFromQuery, seasonOfDate } from "./season";

describe("seasonFromQuery", () => {
  it("opens 2026-27 even when an old link asks for 2025", () => {
    expect(seasonFromQuery("2025")).toBe(2026);
    expect(seasonFromQuery(undefined)).toBe(2026);
    expect(seasonFromQuery("2026")).toBe(2026);
  });
});

describe("seasonOfDate", () => {
  it("puts a night before the 2026-27 opener in 2025-26", () => {
    expect(seasonOfDate("2026-06-13")).toBe(2025);
    expect(seasonOfDate("2026-10-22")).toBe(2026);
  });
});
