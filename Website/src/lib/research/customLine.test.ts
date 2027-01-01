import { describe, expect, it } from "vitest";
import { canStep, defaultCustomLine, nearestHalf, readCustomLine, stepCustomLine, writeCustomLine } from "./customLine";

const games = (...pts: number[]) => pts.map((value) => ({ pts: value, reb: 0, ast: 0, threes: 0, stl: 0, blk: 0 }));

describe("custom line", () => {
  it("starts at the half point nearest the last-10 average", () => {
    expect(nearestHalf(12.2)).toBe(12.5);
    expect(nearestHalf(13)).toBe(13.5);
    expect(nearestHalf(0)).toBe(0.5);
    expect(defaultCustomLine(games(100, ...Array<number>(10).fill(8)), [], "PTS")).toBe(8.5);
    expect(defaultCustomLine([], games(4, 6), "PTS")).toBe(5.5);
    expect(defaultCustomLine([], [], "PTS", games(10, 12))).toBe(11.5);
    expect(defaultCustomLine([], [], "PTS")).toBeNull();
    expect(defaultCustomLine(games(4), [], "DD")).toBe(0.5);
  });

  it("moves in whole steps, never below 0.5", () => {
    expect(stepCustomLine(3.5, 1)).toBe(4.5);
    expect(stepCustomLine(0.5, -1)).toBe(0.5);
    expect(canStep(0.5, -1)).toBe(false);
    expect(canStep(0.5, 1)).toBe(true);
  });

  it("reads and writes the address", () => {
    expect(readCustomLine("7.5")).toBe(7.5);
    for (const bad of [null, "", "7", "-1.5", "999.5", "abc"]) expect(readCustomLine(bad)).toBeNull();
    expect(writeCustomLine(7.5, 7.5)).toBeNull();
    expect(writeCustomLine(8.5, 7.5)).toBe("8.5");
  });
});
