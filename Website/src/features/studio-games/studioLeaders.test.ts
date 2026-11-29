import { describe, expect, it } from "vitest";
import type { LeaderRow } from "@/data/types";
import { rankStudioLeaders } from "./studioLeaders";

function row(partial: Pick<LeaderRow, "id" | "hits" | "sample" | "lastTen" | "grade" | "price">): LeaderRow {
  return {
    kind: "player",
    category: "PTS",
    name: partial.id,
    team: { id: "bos", leagueId: "nba", abbr: "BOS", city: "Boston", nickname: "Celtics", fullName: "Boston Celtics", color: "#007A33", logoKey: null, venue: null },
    headshotKey: null,
    matchupLabel: "@ NYK",
    propLabel: "Over 10 PTS",
    slipShort: "OVER",
    position: "PG",
    line: 10,
    averages: null,
    slipTitle: partial.id,
    slipSubtitle: "",
    gameId: "bos-nyk",
    date: "2026-11-14",
    lastFive: partial.lastTen.slice(-5),
    book: "FD",
    target: { kind: "player", playerId: partial.id, stat: "PTS" },
    ...partial,
  };
}

describe("rankStudioLeaders", () => {
  const high = row({ id: "high", hits: 8, sample: 10, lastTen: [true, true, true, true, true, true, true, true, false, false], grade: "B", price: -120 });
  const betterGrade = row({ id: "grade", hits: 8, sample: 10, lastTen: [true, true, true, true, true, true, true, true, false, false], grade: "A", price: -120 });
  const betterPrice = row({ id: "price", hits: 8, sample: 10, lastTen: [true, true, true, true, true, true, true, true, false, false], grade: "A", price: -105 });
  const lower = row({ id: "low", hits: 5, sample: 10, lastTen: [true, false, true, false, true, false, true, false, true, false], grade: "A", price: 150 });
  const empty = row({ id: "empty", hits: 0, sample: 0, lastTen: [], grade: "A", price: -110 });

  it("ranks by hit rate, then grade, then price, and drops an empty window", () => {
    expect(rankStudioLeaders([lower, high, empty, betterGrade, betterPrice], "l10").map((entry) => entry.id)).toEqual(["price", "grade", "high", "low"]);
  });

  it("uses the season record when that window is selected", () => {
    const season = row({ id: "season", hits: 9, sample: 11, lastTen: [false, false, false, false, false, false, false, false, false, false], grade: "C", price: -110 });
    expect(rankStudioLeaders([lower, season], "season").map((entry) => entry.id)).toEqual(["season", "low"]);
  });
});