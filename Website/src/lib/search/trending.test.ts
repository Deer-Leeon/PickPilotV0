import { describe, expect, it } from "vitest";
import { pickTrending, TREND_SHOW, type TrendGame, type TrendPlayer } from "./trending";

function games(pts: number[], patch?: Partial<TrendGame>): TrendGame[] {
  return pts.map((value, index) => ({
    date: `2026-11-${String(index + 1).padStart(2, "0")}`,
    min: 32,
    pts: value,
    reb: 5,
    ast: 4,
    ...patch,
  }));
}

function player(id: string, teamId: string, log: readonly TrendGame[]): TrendPlayer {
  return { id, teamId, abbr: teamId.toUpperCase(), games: log };
}

const NIGHT = new Set(["bos", "nyk"]);

describe("pickTrending", () => {
  it("ranks the biggest real move on the night first, and says what moved", () => {
    const hot = player("hot", "bos", games([15, 15, 15, 15, 15, 35, 35, 35, 35, 35]));
    const mild = player("mild", "nyk", games([15, 15, 15, 15, 15, 21, 21, 21, 21, 21]));
    const picks = pickTrending([mild, hot], NIGHT, "2026-12-10");
    expect(picks.map((pick) => pick.id)).toEqual(["hot", "mild"]);
    expect(picks[0]?.detail).toBe("BOS · 35.0 points last 5 · 25.0 this season");
  });

  it("leaves out other clubs, a short log, and low minutes, and keeps the night's own game out of the sample", () => {
    const elsewhere = player("else", "sas", games([15, 15, 15, 15, 15, 40, 40, 40, 40, 40]));
    const short = player("short", "bos", games([10, 10, 40, 40, 40]));
    const brief = player("brief", "bos", games([15, 15, 15, 15, 15, 40, 40, 40, 40, 40], { min: 8 }));
    const tonight = player("tonight", "nyk", [...games([20, 20, 20, 20, 20, 20]), { date: "2026-12-10", min: 36, pts: 60, reb: 5, ast: 4 }]);
    const picks = pickTrending([elsewhere, short, brief, tonight], NIGHT, "2026-12-10");
    expect(picks.map((pick) => pick.id)).toEqual(["tonight"]);
    expect(picks[0]?.detail).toBe("NYK · 20.0 points last 5 · 20.0 this season");
  });

  it("keeps a steady player behind anyone who actually moved", () => {
    const hot = player("hot", "bos", games([15, 15, 15, 15, 15, 35, 35, 35, 35, 35]));
    const flat = player("flat", "nyk", games([20, 20, 20, 20, 20, 20, 20, 20, 20, 20]));
    expect(pickTrending([flat, hot], NIGHT, "2026-12-10").map((pick) => pick.id)).toEqual(["hot", "flat"]);
  });

  it("names the stat that actually moved", () => {
    const boards = player(
      "boards",
      "bos",
      games([20, 20, 20, 20, 20, 20, 20, 20, 20, 20]).map((game, index) => ({ ...game, reb: index < 5 ? 4 : 12 })),
    );
    expect(pickTrending([boards], NIGHT, "2026-12-10")[0]?.detail).toBe("BOS · 12.0 rebounds last 5 · 8.0 this season");
  });

  it("keeps five from a club, then takes the other club", () => {
    const celtics = ["a", "b", "c", "d", "e", "f"].map((id, index) =>
      player(id, "bos", games([15, 15, 15, 15, 15, 35 - index, 35 - index, 35 - index, 35 - index, 35 - index])),
    );
    const knick = player("nyk", "nyk", games([15, 15, 15, 15, 15, 21, 21, 21, 21, 21]));
    const picks = pickTrending([...celtics, knick], NIGHT, "2026-12-10", TREND_SHOW);
    expect(picks).toHaveLength(6);
    expect(picks.filter((pick) => pick.id !== "nyk")).toHaveLength(5);
    expect(picks.map((pick) => pick.id)).toContain("nyk");
    expect(picks.map((pick) => pick.id)).not.toContain("f");
  });
});
