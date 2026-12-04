import { describe, expect, it } from "vitest";
import { duelStatRows } from "./duel";

describe("duelStatRows", () => {
  it("gives the higher average the full bar and the other a share of it", () => {
    const rows = duelStatRows({ pts: 16.5, reb: 4.9, ast: 2.3 }, { pts: 29.7, reb: 4.9, ast: 5.3 });
    expect(rows.map((row) => [row.label, row.leader, row.awayPct, row.homePct])).toEqual([
      ["PTS", "home", (16.5 / 29.7) * 100, 100],
      ["REB", "none", 100, 100],
      ["AST", "home", (2.3 / 5.3) * 100, 100],
    ]);
  });

  it("draws no bar when both averages are zero", () => {
    expect(duelStatRows({ pts: 0, reb: 0, ast: 0 }, { pts: 0, reb: 0, ast: 0 })[0]).toMatchObject({
      leader: "none",
      awayPct: 0,
      homePct: 0,
    });
  });
});
