import { describe, expect, it } from "vitest";
import { nightIsCurrent, type PlayerNight } from "./playerNightStore";

const night = { date: "2026-12-11", today: "2026-12-11" } as PlayerNight;

describe("nightIsCurrent", () => {
  it("treats a missing date and today's date as the night on screen", () => {
    expect(nightIsCurrent(night, null)).toBe(true);
    expect(nightIsCurrent(night, "2026-12-11")).toBe(true);
    expect(nightIsCurrent(night, "2026-12-08")).toBe(false);
  });

  it("keeps an older night only while the address still names it", () => {
    const older = { ...night, date: "2026-12-08" };
    expect(nightIsCurrent(older, "2026-12-08")).toBe(true);
    expect(nightIsCurrent(older, null)).toBe(false);
    expect(nightIsCurrent(older, "2026-12-11")).toBe(false);
  });
});
