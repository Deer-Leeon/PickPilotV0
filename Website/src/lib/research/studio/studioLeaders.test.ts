import { describe, expect, it } from "vitest";
import type { LeaderRow } from "@/data/types";
import { filterStudioLeaders, LEADER_BATCH, leaderMarketLabel, leaderMarketOffer, leadersThrough, rankStudioLeaders, studioLeadersQuery } from "./studioLeaders";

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

describe("filterStudioLeaders", () => {
  const base = { hits: 8, sample: 10, lastTen: [true, true, true, true, true, true, true, true, false, false], price: -110 };
  const rows = [
    row({ id: "pts-a", ...base, grade: "A" }),
    { ...row({ id: "reb-b", ...base, grade: "B" }), category: "REB" as const, gameId: "lal-den", target: { kind: "player" as const, playerId: "reb-b", stat: "REB" as const } },
    row({ id: "unpriced", ...base, grade: "A", price: 0 }),
    { ...row({ id: "tomorrow", ...base, grade: "A" }), date: "2026-11-15" },
    { ...row({ id: "team", ...base, grade: "A" }), kind: "team" as const },
  ];
  const ids = (filter: Partial<Parameters<typeof filterStudioLeaders>[1]>) =>
    filterStudioLeaders(rows, { date: "2026-11-14", gameId: null, market: "ALL", gradeA: false, ...filter }).map((entry) => entry.id);

  it("keeps the date's posted player props", () => {
    expect(ids({})).toEqual(["pts-a", "reb-b"]);
  });

  it("narrows by game, market, Grade A and the search", () => {
    expect(ids({ gameId: "lal-den" })).toEqual(["reb-b"]);
    expect(ids({ market: "PTS" })).toEqual(["pts-a"]);
    expect(ids({ gradeA: true })).toEqual(["pts-a"]);
    expect(ids({ query: " REB " })).toEqual(["reb-b"]);
  });

  it("filters on each row's stat, keeps old combo links and lists pick'em rows", () => {
    const on = (id: string, stat: "PRA" | "STL" | "FSPP", more: Partial<LeaderRow> = {}): LeaderRow => ({ ...row({ id, ...base, grade: null }), category: stat, target: { kind: "player", playerId: id, stat }, ...more });
    const list = [on("pra", "PRA", { category: "COMBO" }), on("stl", "STL"), on("fs", "FSPP", { price: 0, book: "PP" })];
    const pick = (market: "PRA" | "COMBO" | "STL" | "ALL") => filterStudioLeaders(list, { date: "2026-11-14", gameId: null, market, gradeA: false }).map((entry) => entry.id);
    expect(pick("PRA")).toEqual(["pra"]);
    expect(pick("COMBO")).toEqual(["pra"]);
    expect(pick("STL")).toEqual(["stl"]);
    expect(rankStudioLeaders(filterStudioLeaders(list, { date: "2026-11-14", gameId: null, market: "ALL", gradeA: false }), "l10").at(-1)?.id).toBe("fs");
    const offer = leaderMarketOffer(list, "BLK");
    expect(offer.stats).toEqual(["PRA", "STL", "BLK", "FSPP"]);
    expect(offer.counts.get("STL")).toBe(1);
    expect(leaderMarketLabel("STL")).toBe("Steals");
    expect(studioLeadersQuery({ market: "STL" }, []).market).toBe("STL");
    expect(leadersThrough(LEADER_BATCH)).toBe(LEADER_BATCH * 2);
  });
});
describe("studioLeadersQuery", () => {
  it("reads the address as the page does, with the default for a value it does not know", () => {
    expect(studioLeadersQuery({ game: "bos-nyk", market: "AST", grade: "A", window: "season" }, ["bos-nyk"])).toEqual({ gameId: "bos-nyk", market: "AST", gradeA: true, window: "season" });
    expect(studioLeadersQuery({ game: "lal-den", market: "X", grade: "B", window: "l3" }, ["bos-nyk"])).toEqual({ gameId: null, market: "ALL", gradeA: false, window: "l10" });
  });
});
