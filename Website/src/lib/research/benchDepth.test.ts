import { describe, expect, it } from "vitest";
import type { BenchGame, BenchGameLine } from "@/data/types";
import { BENCH_SAMPLES, benchDepth, benchDepthBySample } from "./benchDepth";

const starter = (min: number | null, pts: number): BenchGameLine => ({ min, pts, starter: true });
const reserve = (min: number | null, pts: number): BenchGameLine => ({ min, pts, starter: false });

/** Five starters at `startMin` and `startPts` each, and the bench lines given. */
function game(date: string, startMin: number, startPts: number, bench: BenchGameLine[]): BenchGame {
  return { date, lines: [...Array.from({ length: 5 }, () => starter(startMin, startPts)), ...bench] };
}

describe("benchDepth", () => {
  it("splits minutes and points per game between the starters and the bench", () => {
    const games = [game("2026-11-01", 36, 20, [reserve(30, 12), reserve(30, 8)]), game("2026-11-03", 32, 16, [reserve(40, 20), reserve(40, 10)])];
    expect(benchDepth(games, "season")).toEqual({
      games: 2,
      starterMinShare: 340 / 480,
      starters: { min: 170, pts: 90 },
      bench: { min: 70, pts: 25 },
    });
  });

  it("takes the newest ten games for the last 10", () => {
    const games = Array.from({ length: 12 }, (_, day) => game(`2026-11-${String(day + 1).padStart(2, "0")}`, 30, 10, [reserve(90, day)]));
    const last = benchDepth(games, "l10");
    expect(last?.games).toBe(10);
    expect(last?.bench.pts).toBe((2 + 11) / 2);
    expect(benchDepth(games, "season")?.games).toBe(12);
  });

  it("leaves out a game without five starters who played", () => {
    const short: BenchGame = { date: "2026-11-02", lines: [starter(40, 30), starter(40, 30), starter(40, 30), starter(40, 30), starter(0, 0), reserve(80, 40)] };
    const games = [game("2026-11-01", 36, 20, [reserve(60, 15)]), short];
    expect(benchDepth(games, "season")?.games).toBe(1);
  });

  it("leaves out a player who did not play", () => {
    const games = [game("2026-11-01", 36, 20, [reserve(60, 15), reserve(0, 0), reserve(null, 0)])];
    expect(benchDepth(games, "season")?.bench).toEqual({ min: 60, pts: 15 });
  });

  it("is null with no qualifying games, never a zero line", () => {
    expect(benchDepth([], "season")).toBeNull();
    expect(benchDepthBySample([])).toEqual({ l10: null, season: null });
  });

  it("offers the last 10 and the season", () => {
    expect(BENCH_SAMPLES).toEqual(["l10", "season"]);
  });
});
