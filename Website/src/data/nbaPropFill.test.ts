import { describe, expect, it } from "vitest";
import { mergeProps, propFeed, propSides } from "./closingPrices";
import type { SavedGameId } from "./fixtures/nba/realGoat";
import { bookProps, shownProps, trimPropsBody, type SavedProp } from "./fixtures/nba/realGoatFeeds";
import { addBackfilledProps, gamesToBackfill, mergeKeepingBackfill } from "./nbaPropFill";

const game: SavedGameId = { vendorId: 7, date: "2026-12-08", away: "BOS", home: "ATL", season: 2026, state: "final" };
const prop = (more: Partial<SavedProp> = {}): SavedProp => ({ vendorGameId: 7, date: game.date, away: "BOS", home: "ATL", playerId: 1, stat: "PTS", line: 20.5, over: -110, under: -110, ...more });
const row = (prop_type: string, line: number, market: object, vendor = "fanduel") => ({ game_id: 7, player_id: 1, vendor, prop_type, line_value: String(line), market });
const rung = (odds: number) => ({ type: "milestone", odds });
const both = { type: "over_under", over_odds: -115, under_odds: -105 };
const read = (...data: unknown[]) => shownProps(bookProps([{ key: "props:7", kind: "props", body: trimPropsBody({ data }) }], [game]));

describe("new BallDontLie props", () => {
  it("stores a double-double at 0.5 with only a Yes price", () => {
    expect(read(row("double_double", 1, rung(150)), row("triple_double", 0.5, rung(900)))).toEqual([
      prop({ stat: "DD", line: 0.5, over: 150, under: null }),
      prop({ stat: "TD", line: 0.5, over: 900, under: null }),
    ]);
  });

  it("falls back to the milestone nearest even odds", () => {
    expect(read(row("rebounds_1q", 1, rung(-400)), row("rebounds_1q", 2, rung(-120)), row("rebounds_1q", 3, rung(250)), row("points", 20, rung(-110)))).toEqual([
      prop({ stat: "Q1REB", line: 1.5, over: -120, under: null, milestone: true }),
    ]);
  });

  it("prefers any two-sided offer to a milestone", () => {
    expect(read(row("steals", 2, rung(-110)), row("steals", 1.5, both, "draftkings"))).toEqual([prop({ stat: "STL", line: 1.5, over: -115, under: -105, book: "DK" })]);
  });
});

describe("backfill", () => {
  it("adds only new stats to past games", () => {
    const old = prop();
    expect(gamesToBackfill([game], [old], 2026)).toEqual([game]);
    const filled = addBackfilledProps([old], [prop({ line: 18.5 }), prop({ stat: "STL", line: 1.5 })]);
    expect(filled).toEqual([old, prop({ stat: "STL", line: 1.5 })]);
    expect(gamesToBackfill([game], filled, 2026)).toEqual([]);
    expect(mergeKeepingBackfill(filled, [old])).toEqual(filled);
  });
});

describe("merging providers", () => {
  const bdl = prop({ live: true });
  const odds = prop({ stat: "TOV", line: 2.5, over: 0, under: 0, book: "PP", feed: "odds", live: true });

  it("replaces only the same provider's rows", () => {
    const next = { ...odds, line: 3.5 };
    expect(mergeProps([bdl, odds], [next], new Set())).toEqual([bdl, next]);
    expect(mergeProps([bdl, odds], [prop({ line: 21.5, live: true })], new Set())).toEqual([odds, prop({ line: 21.5, live: true })]);
  });

  it("keeps the last lines before tip", () => {
    expect(mergeProps([bdl, odds], [{ ...odds, line: 3.5 }], new Set(["2026-12-08|BOS|ATL"]))).toEqual([bdl, odds]);
  });

  it("writes only the sides that exist", () => {
    expect(propSides(prop({ under: null }))).toEqual([{ side: "over", line: 20.5, price: -110 }]);
    expect(propSides(odds).map((side) => side.price)).toEqual([null, null]);
    expect([propFeed(bdl), propFeed(odds)]).toEqual(["bdl", "odds"]);
  });
});
