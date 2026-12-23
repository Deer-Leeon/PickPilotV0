import { describe, expect, it } from "vitest";
import type { LeaderRow, Team } from "@/data/types";
import { packLeaderBoard, unpackLeaderBoard } from "./leaderBoard";

const team: Team = { id: "bos", leagueId: "nba", abbr: "BOS", city: "Boston", nickname: "Celtics", fullName: "Boston Celtics", color: "#007A33", logoKey: null, venue: null };

function row(playerId: string, stat: "PTS" | "RA", more: Partial<LeaderRow> = {}): LeaderRow {
  return {
    id: `prop:${playerId}:${stat}`, kind: "player", category: stat === "RA" ? "COMBO" : "PTS", name: playerId, team, headshotKey: "1", matchupLabel: "@ NYK",
    propLabel: `Over 9.5 ${stat}`, slipShort: "OVER", position: "PG", line: 9.5, averages: null, slipTitle: "", slipSubtitle: "", gameId: "bos-nyk", date: "2026-12-23",
    hits: 4, sample: 7, lastFive: [true, false, true, true, false], lastTen: [false, true, true, false, true, true, false], price: -110, book: "FD", grade: null,
    target: { kind: "player", playerId, stat }, ...more,
  };
}

describe("packLeaderBoard", () => {
  it("gives back every field the board reads, in the same order", () => {
    const rows = [row("a", "PTS"), row("b", "PTS", { headshotKey: null, line: null, grade: "A" }), row("a", "RA", { lastFive: [true], lastTen: [true] })];
    const back = unpackLeaderBoard(packLeaderBoard("2026-12-23", rows));
    expect(back.map((entry) => entry.id)).toEqual(rows.map((entry) => entry.id));
    back.forEach((entry, index) => {
      const { team: club, ...rest } = entry;
      expect(rows[index]).toMatchObject(rest);
      expect(club).toEqual({ abbr: "BOS", color: "#007A33" });
    });
  });

  it("writes a player once, and leaves out a prop with no price and a team line", () => {
    const board = packLeaderBoard("2026-12-23", [row("a", "PTS"), row("a", "RA"), row("b", "PTS", { price: 0 }), row("c", "PTS", { kind: "team", target: { kind: "game", gameId: "bos-nyk" } })]);
    expect(board.players).toHaveLength(1);
    expect(board.props).toHaveLength(2);
    expect(board.teams).toHaveLength(1);
  });
});
