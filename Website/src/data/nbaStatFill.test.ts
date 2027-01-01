import { describe, expect, it } from "vitest";
import type { SavedPlayerGame } from "./fixtures/nba/realGoat";
import { fetchNightStats, fillStats, keepFilledStats, mergeNightBox, needsFullStats, nightsToFill, statRows } from "./nbaStatFill";
import { gameStats, statRows as definitions } from "./statRows";

const DATE = "2026-12-08";
const saved = (playerId: number, team: string, more: Partial<SavedPlayerGame> = {}): SavedPlayerGame => ({
  season: 2026, date: DATE, away: "BOS", home: "ATL", team, playerId, name: `P${playerId}`, position: "G", min: 30, pts: 20, reb: 5, ast: 5,
  fgm: 8, fga: 16, fg3m: 2, fg3a: 5, ftm: 2, fta: 2, tov: 2, pf: 2, ...more,
});
const game = { id: 9, date: DATE, status: "Final", home_team_id: 1, home_q1: 6, home_q2: 4, visitor_q1: 5, visitor_q2: 3 };
const raw = (id: number, team: string, pts: number, more: Record<string, unknown> = {}) => ({
  min: "10", pts, reb: 1, ast: 1, stl: 2, blk: 1, player: { id }, team: { id: team === "ATL" ? 1 : 2, abbreviation: team }, game, ...more,
});
const rows = (...list: unknown[]) => statRows({ data: list });
const box = [saved(1, "ATL"), saved(2, "BOS"), saved(3, "BOS"), saved(4, "BOS", { min: 0 })];
const night = {
  full: rows(raw(1, "ATL", 20), raw(2, "BOS", 20), raw(3, "BOS", 20, { stl: 0, blk: 0 })),
  q1: rows(raw(1, "ATL", 6), raw(2, "BOS", 5)),
  q2: rows(raw(1, "ATL", 4), raw(2, "BOS", 2), raw(3, "BOS", 1)),
};

describe("fillStats", () => {
  it("adds steals, blocks and quarters, and marks a quarter sat out", () => {
    const { rows: filled, filled: count, rejected } = fillStats(box, night);
    expect(rejected).toEqual([]);
    expect(count).toBe(3);
    expect(filled[0]).toMatchObject({ stl: 2, blk: 1, q1: [6, 1, 1], q2: [4, 1, 1] });
    expect(filled[2]).toMatchObject({ stl: 0, blk: 0, q1: null, q2: [1, 1, 1] });
    expect(filled[3]).toBe(box[3]);
    expect(nightsToFill(filled)).toEqual([]);
  });

  it("leaves out quarters that do not add up, to try again", () => {
    const { rows: filled, rejected } = fillStats(box, { ...night, q1: rows(raw(1, "ATL", 2), raw(2, "BOS", 5)) });
    expect(rejected).toEqual([`${DATE}|BOS|ATL`]);
    expect(filled[0]!.q1).toBeUndefined();
    expect(filled[0]!.stl).toBe(2);
    expect(nightsToFill(filled)).toEqual([DATE]);
    expect(needsFullStats(filled, DATE)).toBe(false);
    expect(nightsToFill(filled, new Set([`${DATE}|BOS|ATL`]))).toEqual([]);
  });

  it("keeps filled fields when a night is rewritten, unless the box score changed", () => {
    const { rows: filled } = fillStats(box, night);
    expect(keepFilledStats(filled, box)[0]).toEqual(filled[0]);
    const fixed = keepFilledStats(filled, [saved(1, "ATL", { pts: 21 }), box[1]!]);
    expect(fixed[1]!.q1).toBeUndefined();
    expect(fixed[1]!.stl).toBe(2);
  });

  it("gives nothing when a page is missing", async () => {
    expect(await fetchNightStats(async (url) => (url.includes("period=2") ? null : { data: [] }), DATE)).toBeNull();
    expect(await fetchNightStats(async () => ({ data: [raw(1, "ATL", 6)] }), DATE, false)).toMatchObject({ full: [] });
  });
});

describe("table rows", () => {
  it("writes only the known fields", () => {
    expect(gameStats({})).toEqual({});
    expect(gameStats({ stl: 0, blk: 1, q1: null, q2: [1, 0, 0] })).toEqual({ stl: 0, blk: 1, q1: null, q2: [1, 0, 0] });
    expect(definitions().find((row) => row.code === "3PM")?.components).toEqual(["fg3m"]);
    expect(definitions().find((row) => row.code === "DD")?.kind).toBe("yes_no");
  });
});

it("keeps a saved game that a new answer left out", () => {
  const other = { ...saved(9, "NYK"), away: "NYK", home: "UTA" };
  const merged = mergeNightBox([...box, other], [saved(1, "ATL", { pts: 30 })]);
  expect(merged).toContainEqual(other);
  expect(merged.filter((row) => row.home === "ATL")).toEqual([saved(1, "ATL", { pts: 30 })]);
});
