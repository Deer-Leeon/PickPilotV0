import { beforeAll, describe, expect, it } from "vitest";
import { getLeaders } from "@/data/repository";
import type { LeaderRow } from "@/data/types";
import { leaderWindowRecord } from "../leaders";
import { broadcastLeaders, type BroadcastLeadersFilter } from "./leaders";

let rows: LeaderRow[];
let base: BroadcastLeadersFilter;

beforeAll(async () => {
  rows = await getLeaders("nba");
  base = { date: rows[0]!.date, gameId: null, needle: "", sample: "season", category: "ALL", unique: false };
});

describe("broadcastLeaders", () => {
  it("keeps the date's rows that have a record over the sample", () => {
    for (const sample of ["l5", "l10", "season"] as const) {
      const leaders = broadcastLeaders(rows, { ...base, sample });
      expect(leaders.length).toBeGreaterThan(0);
      expect(leaders.every(({ row }) => row.date === base.date && leaderWindowRecord(row, sample) !== null)).toBe(true);
    }
  });

  it("narrows to one game, the search and the category", () => {
    const gameId = broadcastLeaders(rows, base)[0]!.row.gameId;
    expect(broadcastLeaders(rows, { ...base, gameId }).every(({ row }) => row.gameId === gameId)).toBe(true);
    const name = broadcastLeaders(rows, base)[0]!.row.name;
    const needle = name.toLowerCase();
    expect(broadcastLeaders(rows, { ...base, needle }).every(({ row }) => `${row.name} ${row.propLabel} ${row.team.abbr}`.toLowerCase().includes(needle))).toBe(true);
    expect(broadcastLeaders(rows, { ...base, category: "REB" }).every(({ row }) => row.category === "REB")).toBe(true);
  });

  it("shows each player once with one edge per player, inside the category", () => {
    const leaders = broadcastLeaders(rows, { ...base, unique: true, category: "PTS" });
    const names = leaders.filter(({ row }) => row.kind === "player").map(({ row }) => row.name);
    expect(new Set(names).size).toBe(names.length);
    expect(leaders.every(({ row }) => row.category === "PTS")).toBe(true);
  });

  it("finds nothing on a date without rows", () => {
    expect(broadcastLeaders(rows, { ...base, date: "1999-01-01" })).toEqual([]);
  });
});
