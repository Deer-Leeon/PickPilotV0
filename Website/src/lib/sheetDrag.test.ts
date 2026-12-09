import { describe, expect, it } from "vitest";
import { dragOffset, PULL_UP, releaseAction } from "./sheetDrag";

describe("dragOffset", () => {
  it("follows the finger down", () => {
    expect(dragOffset(0)).toBe(0);
    expect(dragOffset(140)).toBe(140);
  });

  it("gives a little when pulled up, and never past the limit", () => {
    expect(dragOffset(-10)).toBeLessThan(0);
    expect(dragOffset(-10)).toBeGreaterThan(-10);
    expect(dragOffset(-1000)).toBeGreaterThanOrEqual(-PULL_UP);
  });
});

describe("releaseAction", () => {
  it("closes past 120px on a tall sheet", () => {
    expect(releaseAction({ offset: 119, velocity: 0, height: 700 })).toBe("stay");
    expect(releaseAction({ offset: 120, velocity: 0, height: 700 })).toBe("close");
  });

  it("closes past 30% of a short sheet", () => {
    expect(releaseAction({ offset: 59, velocity: 0, height: 200 })).toBe("stay");
    expect(releaseAction({ offset: 60, velocity: 0, height: 200 })).toBe("close");
  });

  it("closes on a quick flick down from a short distance", () => {
    expect(releaseAction({ offset: 20, velocity: 0.6, height: 700 })).toBe("close");
    expect(releaseAction({ offset: 20, velocity: 0.3, height: 700 })).toBe("stay");
  });

  it("stays when let go above its resting place", () => {
    expect(releaseAction({ offset: -8, velocity: 2, height: 700 })).toBe("stay");
  });
});
