import { describe, expect, it } from "vitest";
import { PLAY_TYPE_KEYS } from "@/lib/research/playTypeRanks";
import { duePlayTypes, mergePlayTypes, parsePlayTypes, playTypeUrl, type SavedPlayType } from "./nbaPlayTypes";
import { NBA_TEAMS } from "./teams";

const HEADERS = ["SEASON_ID", "TEAM_ID", "TYPE_GROUPING", "PPP", "POSS", "PTS"];
const answer = (change: (row: unknown[], index: number) => unknown[] = (row) => row) => ({
  resultSets: [{ headers: HEADERS, rowSet: NBA_TEAMS.map((team, index) => change(["22026", Number(team.logoKey), "Defensive", 0.987, 151, 149], index)) }],
});
const parse = (body: unknown) => parsePlayTypes(body, 2026, "iso", "2027-01-01");
const first = (row: unknown[]) => (_: unknown[], index: number) => (index === 0 ? row : _);
const atl = Number(NBA_TEAMS[0]!.logoKey);

describe("playTypeUrl", () => {
  it("asks for the defensive side of one season", () => {
    const url = new URL(playTypeUrl(2024, "putback"));
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ PlayType: "OffRebound", SeasonYear: "2024-25", TypeGrouping: "defensive", PlayerOrTeam: "T", PerMode: "Totals" });
  });
});

describe("parsePlayTypes", () => {
  it("reads all 30 clubs by their NBA id", () => {
    const rows = parse(answer());
    expect(rows).toHaveLength(30);
    expect(rows[0]).toEqual({ season: 2026, team: "ATL", playType: "iso", poss: 151, points: 149, asOf: "2027-01-01" });
  });

  it.each([
    ["the wrong season", answer(first(["22025", atl, "Defensive", 0.987, 151, 149])), /season 22025/],
    ["the offensive side", answer(first(["22026", atl, "Offensive", 0.987, 151, 149])), /defensive side/],
    ["an unknown club", answer(first(["22026", 1, "Defensive", 0.987, 151, 149])), /unknown club/],
    ["no possessions", answer(first(["22026", atl, "Defensive", 0, 0, 0])), /no possessions/],
    ["figures that disagree", answer(first(["22026", atl, "Defensive", 0.9, 151, 149])), /do not give/],
    ["a club listed twice", answer((row, index) => (index === 1 ? ["22026", atl, "Defensive", 0.987, 151, 149] : row)), /clubs/],
    ["a missing club", { resultSets: [{ headers: HEADERS, rowSet: answer().resultSets[0]!.rowSet.slice(1) }] }, /29 clubs/],
    ["a missing column", { resultSets: [{ headers: HEADERS.slice(1), rowSet: [] }] }, /SEASON_ID/],
    ["a page that is not a table", { message: "blocked" }, /no table/],
    ["nothing", null, /no table/],
  ])("refuses %s", (_, body, reason) => {
    expect(() => parse(body)).toThrow(reason);
  });
});

describe("the save", () => {
  const row = (season: number, playType: SavedPlayType["playType"], asOf = "2027-01-01", points = 90): SavedPlayType => ({ season, team: "ATL", playType, poss: 100, points, asOf });

  it("replaces only the season and type that arrived", () => {
    const merged = mergePlayTypes([row(2025, "iso"), row(2026, "iso"), row(2026, "transition")], [row(2026, "iso", "2027-01-02", 95)]);
    expect(merged.map((item) => [item.season, item.playType, item.points])).toEqual([[2025, "iso", 90], [2026, "iso", 95], [2026, "transition", 90]]);
  });

  it("reads a finished season once and the current one each day", () => {
    const saved = [2024, 2025, 2026].flatMap((season) => PLAY_TYPE_KEYS.map((key) => row(season, key)));
    expect(duePlayTypes([], [2024, 2025, 2026], 2026, "2027-01-01")).toHaveLength(24);
    expect(duePlayTypes(saved, [2024, 2025, 2026], 2026, "2027-01-01")).toEqual([]);
    expect(duePlayTypes(saved, [2024, 2025, 2026], 2026, "2027-01-02").map((item) => item.season)).toEqual(Array(8).fill(2026));
  });
});
