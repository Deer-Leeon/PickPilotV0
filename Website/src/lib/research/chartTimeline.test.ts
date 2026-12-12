import { describe, expect, it } from "vitest";
import { chartColumns, type ChartGame } from "./chartTimeline";

function game(date: string): ChartGame {
  return { id: date, date, opponentAbbr: "DEN", opponentLogoKey: null, isHome: true };
}

const played = ["2026-11-16", "2026-11-18", "2026-11-20"].map(game);
const missed = ["2026-11-22", "2026-11-28", "2026-12-07"].map(game);

describe("chartColumns", () => {
  it("keeps a missed night on the season chart after the last game he played", () => {
    const columns = chartColumns(played, missed, "season");
    expect(columns.map((column) => [column.date, column.played])).toEqual([
      ["2026-11-16", true],
      ["2026-11-18", true],
      ["2026-11-20", true],
      ["2026-11-22", false],
      ["2026-11-28", false],
      ["2026-12-07", false],
    ]);
  });

  it("leaves a miss out of last 5 when it is after those games", () => {
    expect(chartColumns(played, missed, "l5").map((column) => column.date)).toEqual(["2026-11-16", "2026-11-18", "2026-11-20"]);
  });

  it("keeps a miss that falls between the played games of the window", () => {
    const window = [game("2026-11-16"), game("2026-11-20")];
    const around = [game("2026-11-18"), game("2026-11-22")];
    expect(chartColumns(window, around, "l10").map((column) => [column.date, column.played])).toEqual([
      ["2026-11-16", true],
      ["2026-11-18", false],
      ["2026-11-20", true],
    ]);
  });

  it("draws nothing when he has not played", () => {
    expect(chartColumns([], missed, "season")).toEqual([]);
  });
});
